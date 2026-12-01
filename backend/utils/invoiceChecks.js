// Duplicate and error checks for invoices — before saving (a draft) and afterwards (a scan of stored invoices).
// Every check returns { severity: "error" | "warn" | "info", code, message }.
//   error  something is almost certainly wrong (duplicate number, totals that don't add up)
//   warn   worth a second look (GSTIN typo, tax split that does not match the place of supply)
//   info   a tip

import { checkGstin, KNOWN_GST_RATES, STATE_NAMES, stateCodeOf } from "./gst.js";
import { isInterState } from "./documentBuilder.js";
import { round2, toNum } from "./invoiceStatus.js";

const DAY = 86400000;
const stateOf = (code) => STATE_NAMES[code] || code;
const rupees = (n) => `₹${Math.round(toNum(n)).toLocaleString("en-IN")}`;
const dateText = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const issue = (severity, code, message, extra = {}) => ({ severity, code, message, ...extra });

const gstinIssues = (label, gstin) => {
  const r = checkGstin(gstin);
  if (r === "format") return [issue("warn", "gstin-format", `${label} GSTIN “${gstin}” is not in the right format (15 characters, e.g. 27AAPFU0939F1ZV).`)];
  if (r === "checksum") return [issue("warn", "gstin-checksum", `${label} GSTIN “${gstin}” fails the GSTIN check digit — there is probably a typo.`)];
  return [];
};

// the same rule documentBuilder uses to split tax, so the warning matches what will be printed
const placeAndGstIssues = ({ companyGst, customerGst, placeOfSupply }) => {
  const out = [];
  const pos = stateCodeOf(placeOfSupply);
  const custState = checkGstin(customerGst) === "ok" ? stateCodeOf(customerGst) : "";
  if (!stateCodeOf(companyGst) && pos) {
    out.push(issue("info", "no-company-gstin", "Your company has no valid GSTIN saved, so tax is split as CGST + SGST. Add it in Company to get the split right."));
  }
  if (custState && pos && custState !== pos) {
    out.push(issue("warn", "pos-vs-customer", `The customer's GSTIN is registered in ${stateOf(custState)}, but the place of supply is ${stateOf(pos)}. Check which state the tax should follow.`));
  }
  return out;
};

/**
 * Checks for an invoice that is being written.
 *   draft     { type, editingId, number, date, dueDate, placeOfSupply, items[], additionalCharges }
 *   customer  the saved customer record (or null)      company  the saved company record (or null)
 *   others    the user's other invoices that could clash (same number, or same customer recently)
 *   catalogue the user's saved items, to compare GST rates
 */
export const checkDraft = ({ draft, customer, company, others = [], catalogue = [], now = new Date() }) => {
  const out = [];
  const items = (draft.items || []).filter((i) => String(i.name || "").trim());
  const isInvoice = draft.type === "invoice";
  const taxable = items.reduce((s, i) => s + Math.max(0, toNum(i.quantity) * toNum(i.price) - toNum(i.discount)), 0);
  const tax = items.reduce((s, i) => s + Math.max(0, toNum(i.quantity) * toNum(i.price) - toNum(i.discount)) * toNum(i.gstRate) / 100, 0);
  const total = round2(taxable + tax + Math.max(0, toNum(draft.additionalCharges)));

  // ---- duplicates ----
  if (isInvoice) {
    const live = others.filter((o) => o.status !== "cancelled" && String(o._id) !== String(draft.editingId || ""));
    const same = draft.number && live.find((o) => o.invoiceNumber === draft.number);
    if (same) out.push(issue("error", "dup-number", `Invoice number ${draft.number} is already used by another invoice (${same.customer?.name || "unknown customer"}, ${rupees(same.totalAmount)}).`));

    if (customer && total > 0) {
      const day = new Date(draft.date || now).getTime();
      const twin = live.find((o) => String(o.customer?.customerId) === String(customer._id)
        && Math.abs(round2(o.totalAmount) - total) < 0.01
        && Math.abs(new Date(o.date).getTime() - day) <= 7 * DAY
        && o.invoiceNumber !== draft.number);
      if (twin) out.push(issue("warn", "dup-similar", `${twin.invoiceNumber} for ${customer.name} has the same amount (${rupees(total)}) on ${dateText(twin.date)}. Is this a duplicate?`));
    }
  }

  // ---- GSTIN and place of supply ----
  if (customer) out.push(...gstinIssues(`${customer.name}'s`, customer.gstNumber));
  if (company) out.push(...gstinIssues("Your company's", company.companyGST));
  out.push(...placeAndGstIssues({ companyGst: company?.companyGST, customerGst: customer?.gstNumber, placeOfSupply: draft.placeOfSupply }));

  // ---- lines ----
  const seen = new Map();
  for (const i of items) {
    const name = String(i.name).trim();
    const rate = toNum(i.gstRate);
    if (!KNOWN_GST_RATES.includes(rate)) out.push(issue("warn", "rate-unusual", `“${name}” has a GST rate of ${rate}%, which is not a standard slab (0, 3, 5, 12, 18, 28).`));
    const saved = catalogue.find((c) => String(c.name || "").trim().toLowerCase() === name.toLowerCase());
    if (saved && saved.gstRate != null && Number(saved.gstRate) !== rate) out.push(issue("warn", "rate-catalogue", `“${name}” is saved with ${saved.gstRate}% GST in your items, but this line uses ${rate}%.`));
    if (toNum(i.price) === 0) out.push(issue("warn", "zero-price", `“${name}” has no price.`));
    if (toNum(i.discount) > toNum(i.quantity) * toNum(i.price) && toNum(i.price) > 0) out.push(issue("warn", "discount-too-big", `The discount on “${name}” is more than the line amount.`));
    if (!String(i.hsnCode || "").trim() && company && stateCodeOf(company.companyGST)) out.push(issue("info", "no-hsn", `Add an HSN/SAC code for “${name}” — GST invoices normally need one.`));
    seen.set(name.toLowerCase(), (seen.get(name.toLowerCase()) || 0) + 1);
  }
  for (const [name, n] of seen) if (n > 1) out.push(issue("info", "repeat-item", `“${name}” appears on ${n} lines. Combine them if that was not intended.`));

  // ---- dates ----
  const date = draft.date ? new Date(draft.date) : null;
  if (date && date.getTime() > now.getTime() + DAY) out.push(issue("warn", "future-date", `The ${draft.type === "invoice" ? "invoice" : "document"} date is in the future (${dateText(date)}).`));
  if (date && now.getTime() - date.getTime() > 365 * DAY) out.push(issue("info", "old-date", `The date is more than a year old (${dateText(date)}).`));
  if (isInvoice && date && draft.dueDate && new Date(draft.dueDate) < date) out.push(issue("warn", "due-before-date", "The due date is before the invoice date."));

  const rank = { error: 0, warn: 1, info: 2 };
  return out.sort((a, b) => rank[a.severity] - rank[b.severity]);
};

/** Scan stored invoices for mistakes that already got saved. */
export const scanInvoices = (invoices) => {
  const out = [];
  const byNumber = new Map();
  for (const inv of invoices) {
    if (inv.status === "cancelled") continue;
    byNumber.set(inv.invoiceNumber, [...(byNumber.get(inv.invoiceNumber) || []), inv]);
  }

  for (const inv of invoices) {
    if (inv.status === "cancelled") continue;
    const tag = { invoiceId: String(inv._id), number: inv.invoiceNumber, customer: inv.customer?.name || "", amount: round2(inv.totalAmount), date: inv.date };
    const add = (severity, code, message) => out.push({ ...tag, ...issue(severity, code, message) });

    const dups = byNumber.get(inv.invoiceNumber) || [];
    if (dups.length > 1 && String(dups[0]._id) !== String(inv._id)) add("error", "dup-number", `Number ${inv.invoiceNumber} is used on ${dups.length} invoices.`);

    for (const g of gstinIssues("Customer", inv.customer?.customerGst)) add(g.severity, g.code, g.message);
    for (const g of gstinIssues("Company", inv.company?.gst)) add(g.severity, g.code, g.message);
    for (const g of placeAndGstIssues({ companyGst: inv.company?.gst, customerGst: inv.customer?.customerGst, placeOfSupply: inv.placeOfSupply })) {
      if (g.code !== "no-company-gstin") add(g.severity, g.code, g.message);
    }

    // tax split must follow the place of supply
    const cs = toNum(inv.cgst) + toNum(inv.sgst), ig = toNum(inv.igst);
    const known = stateCodeOf(inv.company?.gst) && stateCodeOf(inv.placeOfSupply);
    if (known) {
      const inter = isInterState(inv.company.gst, inv.placeOfSupply);
      if (inter && cs > 0) add("error", "split-mismatch", `This is a supply to ${stateOf(stateCodeOf(inv.placeOfSupply))} from another state, so it needs IGST — but CGST + SGST (${rupees(cs)}) was charged.`);
      if (!inter && ig > 0) add("error", "split-mismatch", `Both parties are in ${stateOf(stateCodeOf(inv.placeOfSupply))}, so it needs CGST + SGST — but IGST (${rupees(ig)}) was charged.`);
    }

    // the numbers must add up
    const itemTax = (inv.items || []).reduce((s, i) => s + toNum(i.taxAmount), 0);
    if (Math.abs(itemTax - (cs + ig)) > 1) add("warn", "tax-mismatch", `Tax on the lines (${rupees(itemTax)}) is not the same as the tax on the invoice (${rupees(cs + ig)}).`);
    const expected = round2(toNum(inv.subTotal) + cs + ig + toNum(inv.additionalCharges));
    if (Math.abs(expected - round2(inv.totalAmount)) > 1) add("error", "total-mismatch", `The total (${rupees(inv.totalAmount)}) does not match sub-total + tax + charges (${rupees(expected)}).`);
    if (round2(inv.paidAmount) > round2(inv.totalAmount) + 0.01) add("warn", "overpaid", `Payments (${rupees(inv.paidAmount)}) are more than the invoice total.`);
    for (const l of inv.items || []) if (!KNOWN_GST_RATES.includes(toNum(l.gstRate))) { add("warn", "rate-unusual", `“${l.name}” uses an unusual GST rate of ${l.gstRate}%.`); break; }
  }

  const rank = { error: 0, warn: 1, info: 2 };
  return out.sort((a, b) => rank[a.severity] - rank[b.severity]);
};

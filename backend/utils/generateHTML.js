import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { DOC_TYPES } from "./documentBuilder.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE_PATH = path.join(__dirname, "..", "template", "invoice.html");

// Everything a user typed ends up inside HTML that a headless browser renders,
// so it must be escaped.
const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const money = (n) => Number(n || 0).toFixed(2);

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric"
  }) : "-";

const DEFAULT_TERMS = {
  invoice: "Goods once sold will not be taken back unless found defective at the time of delivery. Payment is due by the date shown above.",
  quotation: "This quotation is valid until the date shown above. Prices are subject to change after that date.",
  proforma: "This is not a tax invoice. A tax invoice will be issued on confirmation of the order.",
  challan: "Goods are delivered for the purpose stated and remain the property of the supplier until invoiced.",
  creditnote: "This credit note is issued against the invoice referenced above.",
  salesreturn: "Goods returned are subject to inspection by the supplier.",
};

/**
 * Build the printable HTML for an invoice or any other sales document.
 * `type` is "invoice" or one of the document types.
 */
export const generateHTML = (doc, type = "invoice") => {
  let template = fs.readFileSync(TEMPLATE_PATH, "utf-8");
  const meta = DOC_TYPES[type] || DOC_TYPES.invoice;
  const isInvoice = type === "invoice";

  const number = isInvoice ? doc.invoiceNumber : doc.docNumber;
  const dueDate = isInvoice ? doc.dueDate : doc.validUntil;
  const notes = isInvoice ? doc.Remark : doc.notes;
  const rows = doc.items || [];

  // ── TOTALS ────────────────────────────────────────────────────
  const gstTotal = (doc.cgst || 0) + (doc.sgst || 0) + (doc.igst || 0);
  const totalQty = rows.reduce((acc, item) => acc + (item.quantity || 0), 0);
  const totalItemsQty = `${rows.length} / ${totalQty}`;

  // ── ITEMS TABLE HTML ──────────────────────────────────────────
  const itemsHTML = rows.map((item, index) => {
    const quantity = item.quantity || 0;
    const price = item.price || 0;
    const taxable = item.taxable ?? (price * quantity - (item.discount || 0));
    const gstRate = item.gstRate || 0;
    const taxAmount = item.taxAmount ?? (taxable * gstRate) / 100;
    const itemTotal = item.total ?? (taxable + taxAmount);

    return `
      <tr>
        <td>${index + 1}</td>
        <td><strong>${esc(item.name) || "-"}</strong></td>
        <td>${esc(item.hsnCode) || "-"}</td>
        <td>₹${money(price)}</td>
        <td>${quantity}${item.unit ? " " + esc(item.unit) : ""}</td>
        <td>₹${money(taxable)}</td>
        <td>₹${money(taxAmount)}${gstRate ? ` (${gstRate}%)` : ""}</td>
        <td>₹${money(itemTotal)}</td>
      </tr>
    `;
  }).join("");

  // ── META LINE ─────────────────────────────────────────────────
  const metaParts = [
    `<span><strong>${esc(meta.label)} #:</strong> ${esc(number)}</span>`,
    `<span><strong>${esc(meta.dateLabel)}:</strong> ${formatDate(doc.date || doc.createdAt)}</span>`,
  ];
  if (meta.dueLabel && dueDate) metaParts.push(`<span><strong>${esc(meta.dueLabel)}:</strong> ${formatDate(dueDate)}</span>`);
  if (doc.refInvoice?.invoiceNumber) metaParts.push(`<span><strong>Against Invoice:</strong> ${esc(doc.refInvoice.invoiceNumber)}</span>`);
  if (doc.vehicleNo) metaParts.push(`<span><strong>Vehicle:</strong> ${esc(doc.vehicleNo)}</span>`);
  if (doc.transporter) metaParts.push(`<span><strong>Transporter:</strong> ${esc(doc.transporter)}</span>`);

  // ── TAX ROWS ──────────────────────────────────────────────────
  const row = (label, value) =>
    `<div class="totals-row"><span class="t-label">${label}:</span><span class="t-val">₹${money(value)}</span></div>`;
  let taxRows = doc.igst > 0
    ? row("IGST", doc.igst)
    : row("CGST", doc.cgst) + row("SGST", doc.sgst);
  if (!gstTotal) taxRows = row("GST", 0);
  if (doc.additionalCharges > 0) taxRows += row("Additional Charges", doc.additionalCharges);

  // ── PAYABLE BLOCK (invoices only) ─────────────────────────────
  let payableBlock = "";
  if (isInvoice) {
    const paid = doc.paidAmount || 0;
    const balance = Math.max(0, (doc.totalAmount || 0) - paid);
    payableBlock = paid > 0
      ? `<div class="amount-payable-row"><span class="t-label">Amount Received:</span><span class="t-val">₹${money(paid)}</span></div>
         <div class="amount-payable-row"><span class="t-label">Balance Due:</span><span class="t-val">₹${money(balance)}</span></div>`
      : `<div class="amount-payable-row"><span class="t-label">Amount Payable:</span><span class="t-val">₹${money(doc.totalAmount)}</span></div>`;
  }

  // ── NOTES / TERMS ─────────────────────────────────────────────
  const noteLines = [];
  if (doc.reason) noteLines.push(`<h4>Reason:</h4><p>${esc(doc.reason)}</p>`);
  if (notes) noteLines.push(`<h4>Notes:</h4><p>${esc(notes).replace(/\n/g, "<br>")}</p>`);
  noteLines.push(`<h4>Terms and Conditions:</h4><p>${esc(doc.terms || DEFAULT_TERMS[type]).replace(/\n/g, "<br>")}</p>`);
  const notesBlock = `<div class="notes-terms">${noteLines.join("")}</div>`;

  // ── SIGNATURE ─────────────────────────────────────────────────
  const sigUrl = doc.signature?.imageUrl;
  const signatureImg = sigUrl
    ? `<img src="${esc(sigUrl)}" alt="Signature" style="max-height:56px;max-width:170px;display:block;margin:6px 0;" />`
    : "";

  // function-free split/join keeps "$" in user text from being treated specially
  const put = (key, value, { raw = false } = {}) => {
    const text = value === undefined || value === null || value === "" ? "-" : String(value);
    template = template.split(key).join(raw ? text : esc(text));
  };
  const putRaw = (key, html) => { template = template.split(key).join(html); };

  putRaw("{{docTitleA}}", esc(meta.title[0]));
  putRaw("{{docTitleB}}", esc(meta.title[1]));

  // ── COMPANY ───────────────────────────────────────────────────
  put("{{companyName}}", doc.company?.name);
  put("{{companyGST}}", doc.company?.gst);
  put("{{companyAddress}}", doc.company?.address);
  put("{{companyPhone}}", doc.company?.companyMobileNo);
  put("{{companyEmail}}", doc.company?.companyEmail);
  putRaw("{{companyLogo}}", esc(doc.company?.companyLogo || ""));

  // ── META ──────────────────────────────────────────────────────
  putRaw("{{metaBlock}}", metaParts.join("\n"));

  // ── CUSTOMER ──────────────────────────────────────────────────
  put("{{customerName}}", doc.customer?.name);
  put("{{customerCompany}}", doc.customer?.company || "-");
  put("{{customerGST}}", doc.customer?.customerGst);
  put("{{customerPhone}}", doc.customer?.phone);
  put("{{customerEmail}}", doc.customer?.customerEmail);
  put("{{billingAddress}}", doc.customer?.address);
  put("{{shippingAddress}}", doc.customer?.address);

  // ── SUPPLY & ITEMS ────────────────────────────────────────────
  put("{{placeOfSupply}}", doc.placeOfSupply);
  putRaw("{{items}}", itemsHTML);
  put("{{totalItemsQty}}", totalItemsQty);

  // ── TOTALS ────────────────────────────────────────────────────
  put("{{subTotal}}", money(doc.subTotal));
  putRaw("{{taxRows}}", taxRows);
  put("{{gstTotal}}", money(gstTotal));
  put("{{billAmount}}", money(doc.totalAmount));
  put("{{amountInWords}}", numberToWords(doc.totalAmount || 0));
  putRaw("{{payableBlock}}", payableBlock);

  // ── BOTTOM ────────────────────────────────────────────────────
  putRaw("{{bankBlock}}", "");
  putRaw("{{signatureImg}}", signatureImg);
  putRaw("{{notesBlock}}", notesBlock);

  return template;
};

// ════════════════════════════════════════════════════════════════
// AMOUNT IN WORDS  (handles up to crores)
// ════════════════════════════════════════════════════════════════
function numberToWords(amount) {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven",
    "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen",
    "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty",
    "Sixty", "Seventy", "Eighty", "Ninety"];

  const toWords = (n) => {
    if (n === 0) return "";
    if (n < 20) return ones[n] + " ";
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "") + " ";
    if (n < 1000) return ones[Math.floor(n / 100)] + " Hundred " + toWords(n % 100);
    if (n < 100000) return toWords(Math.floor(n / 1000)) + "Thousand " + toWords(n % 1000);
    if (n < 10000000) return toWords(Math.floor(n / 100000)) + "Lakh " + toWords(n % 100000);
    return toWords(Math.floor(n / 10000000)) + "Crore " + toWords(n % 10000000);
  };

  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);

  let result = "INR " + (toWords(rupees).trim() || "Zero") + " Rupees";
  if (paise > 0) result += " and " + toWords(paise).trim() + " Paise";
  result += " Only";

  return result;
}

// Shared building blocks for invoices and the other sales documents
// (quotation, proforma, delivery challan, credit note, sales return).

import crypto from "crypto";
import { toNum, round2 } from "./invoiceStatus.js";
import companymodel from "../models/company.js";

// title: the heading printed on the PDF, split in two so it can be styled
export const DOC_TYPES = {
  invoice:     { label: "Invoice",          prefix: "INV", title: ["TAX", "INVOICE"],         dateLabel: "Invoice Date",  dueLabel: "Due Date" },
  quotation:   { label: "Quotation",        prefix: "QT",  title: ["", "QUOTATION"],          dateLabel: "Quotation Date", dueLabel: "Valid Until" },
  proforma:    { label: "Proforma Invoice", prefix: "PI",  title: ["PROFORMA", "INVOICE"],    dateLabel: "Date",          dueLabel: "Valid Until" },
  challan:     { label: "Delivery Challan", prefix: "DC",  title: ["DELIVERY", "CHALLAN"],    dateLabel: "Challan Date",  dueLabel: "Delivery Date" },
  creditnote:  { label: "Credit Note",      prefix: "CN",  title: ["CREDIT", "NOTE"],         dateLabel: "Date",          dueLabel: "" },
  salesreturn: { label: "Sales Return",     prefix: "SR",  title: ["SALES", "RETURN"],        dateLabel: "Return Date",   dueLabel: "" },
};

export const DOCUMENT_TYPES = ["quotation", "proforma", "challan", "creditnote", "salesreturn"];

// allowed statuses per document type; the first one is the starting status
export const DOC_STATUSES = {
  quotation:   ["draft", "sent", "accepted", "rejected", "converted"],
  proforma:    ["draft", "sent", "converted", "cancelled"],
  challan:     ["draft", "dispatched", "delivered", "converted", "cancelled"],
  creditnote:  ["issued", "cancelled"],
  salesreturn: ["issued", "cancelled"],
};

export const newShareToken = () => crypto.randomBytes(18).toString("base64url");

// CGST+SGST for same-state supply, IGST otherwise. State is compared using the
// first two digits of the company GSTIN and the place of supply ("24 - Gujarat").
export const isInterState = (companyGst, placeOfSupply) => {
  const companyCode = String(companyGst || "").trim().slice(0, 2);
  const supplyCode = String(placeOfSupply || "").split("-")[0].trim();
  if (!/^\d{2}$/.test(companyCode) || !/^\d{2}$/.test(supplyCode)) return false;
  return companyCode !== supplyCode;
};

// Does this company charge GST? Read from the saved company, never from the browser. Unknown = yes.
export const gstOn = async (userId, company) => {
  if (!company?._id || !/^[a-f0-9]{24}$/i.test(String(company._id))) return true;
  const co = await companymodel.findOne({ _id: company._id, userId }).select("gstEnabled").lean();
  return co?.gstEnabled !== false;
};

/** Rebuild every line on the server so totals never depend on the browser. gst=false forces 0% on every line. */
export const buildLines = (items, { gst = true } = {}) => {
  const lines = (items || []).map((item) => {
    const quantity = toNum(item.quantity);
    const price = toNum(item.price);
    const discount = toNum(item.discount);
    const gstRate = gst ? toNum(item.gstRate) : 0;
    const taxable = round2(toNum(item.taxable, quantity * price - discount));
    const taxAmount = round2((taxable * gstRate) / 100);

    return {
      name: String(item.name || "").trim(),
      price,
      quantity,
      discount,
      gstRate,
      taxable,
      taxAmount,
      total: round2(taxable + taxAmount),
      hsnCode: item.hsnCode || "",
      unit: item.unit || "",
    };
  });

  const bad = lines.some((l) => !l.name || l.quantity <= 0 || l.price < 0 || l.taxable < 0);
  return { lines, error: bad ? "Every item needs a name, a quantity and a valid price" : null };
};

export const computeTotals = (lines, { additionalCharges, clientTotal, companyGst, placeOfSupply }) => {
  const subTotal = round2(lines.reduce((s, i) => s + i.taxable, 0));
  const tax = round2(lines.reduce((s, i) => s + i.taxAmount, 0));

  // older clients only send the grand total: derive the extra charge from it
  const extra = additionalCharges !== undefined && additionalCharges !== null && additionalCharges !== ""
    ? Math.max(0, round2(additionalCharges))
    : Math.max(0, round2(toNum(clientTotal) - subTotal - tax));

  const inter = isInterState(companyGst, placeOfSupply);

  return {
    subTotal,
    cgst: inter ? 0 : round2(tax / 2),
    sgst: inter ? 0 : round2(tax / 2),
    igst: inter ? tax : 0,
    additionalCharges: extra,
    totalAmount: round2(subTotal + tax + extra),
  };
};

export const snapshotCompany = (company = {}) => ({
  companyId: company._id,
  name: company.compnayName || "",
  gst: company.gstEnabled === false ? "" : (company.companyGST || ""),
  gstEnabled: company.gstEnabled !== false,
  address: `${company.companyAddress || ""}, ${company.companyCity || ""}`,
  companyMobileNo: company.companyMobileNo || "",
  companyEmail: company.companyEmail || "",
  companyLogo: company.companyProfile || "",
});

export const snapshotCustomer = (customer = {}) => ({
  customerId: customer._id || customer.customerId,
  name: customer.name || "",
  phone: customer.phone || "",
  address: customer.address
    ? `${customer.address.line1 || ""}, ${customer.address.city || ""}`
    : "",
  customerGst: customer.gstNumber || "",
  customerEmail: customer.email || "",
});

export const snapshotSignature = (signature = {}) => ({
  signatureId: signature._id,
  imageUrl: signature.signatureImage || "",
});

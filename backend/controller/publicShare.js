// Read-only endpoints behind a share link. No login: the unguessable token is the key.

import invoice from "../models/invoice.js";
import documentModel from "../models/document.js";
import { generatePDF } from "../utils/generatePDF.js";
import { DOC_TYPES } from "../utils/documentBuilder.js";
import { balanceOf } from "../utils/invoiceStatus.js";
import companymodel from "../models/company.js";
import { buildPaymentInfo } from "../utils/payments.js";

const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;

const findByToken = async (token) => {
  if (!TOKEN_RE.test(token || "")) return null;

  const inv = await invoice.findOne({ shareToken: token });
  if (inv && inv.status !== "cancelled") return { doc: inv, type: "invoice" };

  const doc = await documentModel.findOne({ shareToken: token });
  if (doc && doc.status !== "cancelled") return { doc, type: doc.type };
  return null;
};

// only what the recipient needs — never ids, user ids or share tokens
const present = ({ doc, type }, pay = null) => {
  const isInvoice = type === "invoice";
  return {
    type,
    label: DOC_TYPES[type].label,
    number: isInvoice ? doc.invoiceNumber : doc.docNumber,
    status: doc.displayStatus,
    date: doc.date || doc.createdAt,
    dueDate: isInvoice ? doc.dueDate : doc.validUntil,
    dueLabel: DOC_TYPES[type].dueLabel,
    placeOfSupply: doc.placeOfSupply,
    company: {
      name: doc.company?.name, gst: doc.company?.gst, address: doc.company?.address,
      phone: doc.company?.companyMobileNo, email: doc.company?.companyEmail, logo: doc.company?.companyLogo,
    },
    customer: { name: doc.customer?.name, gst: doc.customer?.customerGst, address: doc.customer?.address },
    items: (doc.items || []).map((i) => ({
      name: i.name, hsnCode: i.hsnCode, quantity: i.quantity, unit: i.unit, price: i.price,
      gstRate: i.gstRate, taxable: i.taxable, taxAmount: i.taxAmount, total: i.total,
    })),
    subTotal: doc.subTotal, cgst: doc.cgst, sgst: doc.sgst, igst: doc.igst,
    additionalCharges: doc.additionalCharges, totalAmount: doc.totalAmount,
    paidAmount: isInvoice ? doc.paidAmount : undefined,
    balance: isInvoice ? balanceOf(doc) : undefined,
    notes: isInvoice ? doc.Remark : doc.notes,
    terms: doc.terms,
    reason: doc.reason,
    refInvoiceNumber: doc.refInvoice?.invoiceNumber,
    signature: doc.signature?.imageUrl,
    pay: pay && { amount: pay.amount, upiId: pay.upiId, link: pay.link, qr: pay.qr, bank: pay.bank },
  };
};

export const getSharedDocument = async (req, res) => {
  try {
    const found = await findByToken(req.params.token);
    if (!found) return res.status(404).json({ success: false, message: "This link is invalid or has been turned off." });
    let pay = null;
    try {
      const company = found.doc.company?.companyId
        ? await companymodel.findOne({ _id: found.doc.company.companyId, userId: found.doc.userId })
        : null;
      pay = await buildPaymentInfo(found.doc, found.type, company);
    } catch { /* payment details are optional */ }
    res.status(200).json({ success: true, document: present(found, pay) });
  } catch (error) {
    res.status(500).json({ success: false, message: "Something went wrong" });
  }
};

export const getSharedPDF = async (req, res) => {
  try {
    const found = await findByToken(req.params.token);
    if (!found) return res.status(404).json({ success: false, message: "This link is invalid or has been turned off." });
    await generatePDF(found.doc, res, found.type);
  } catch (error) {
    res.status(500).json({ success: false, message: "Something went wrong" });
  }
};

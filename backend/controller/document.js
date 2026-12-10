// Quotations, proforma invoices, delivery challans, credit notes and sales returns.

import mongoose from "mongoose";
import documentModel from "../models/document.js";
import invoice from "../models/invoice.js";
import { generatePDF } from "../utils/generatePDF.js";
import { toNum, round2, balanceOf } from "../utils/invoiceStatus.js";
import {
  DOC_TYPES, DOCUMENT_TYPES, DOC_STATUSES,
  gstOn, buildLines, computeTotals, snapshotCompany, snapshotCustomer, snapshotSignature, newShareToken
} from "../utils/documentBuilder.js";
import { nextInvoiceNumber } from "./invoice.js";
import { moveStock, reverseMoves } from "../utils/stock.js";
import { PlanError, assertCanCreateInvoice, sendPlanError } from "../utils/plans.js";

const isValidId = (id) => mongoose.isValidObjectId(id);
const fail = (res, code, message) => res.status(code).json({ success: false, message });
const isCredit = (type) => type === "creditnote" || type === "salesreturn";

// ---------- numbering: QT/2026/0001, DC/2026/0003 ... ----------
const nextDocNumber = async (userId, type) => {
  const year = new Date().getFullYear();
  const prefix = DOC_TYPES[type].prefix;
  const last = await documentModel
    .findOne({ userId, type, docNumber: new RegExp(`^${prefix}/${year}/`) })
    .sort({ createdAt: -1 });

  let next = 1;
  if (last) {
    const n = parseInt(last.docNumber.split("/").pop(), 10);
    next = Number.isFinite(n) ? n + 1 : (await documentModel.countDocuments({ userId, type })) + 1;
  }
  return `${prefix}/${year}/${String(next).padStart(4, "0")}`;
};

// ---------- credit adjustment against an invoice ----------
const applyCredit = async (inv, doc) => {
  const amount = Math.min(round2(doc.totalAmount), balanceOf(inv));
  if (amount <= 0) return 0;
  inv.payments.push({
    amount,
    method: "Credit Note",
    date: doc.date || new Date(),
    note: doc.docNumber,
    refType: doc.type,
    refId: doc._id,
  });
  inv.paidAmount = round2(toNum(inv.paidAmount) + amount);
  await inv.save();
  return amount;
};

const reverseCredit = async (doc) => {
  if (!doc.refInvoice?.invoiceId) return;
  const inv = await invoice.findOne({ _id: doc.refInvoice.invoiceId, userId: doc.userId });
  if (!inv) return;
  const before = inv.payments.length;
  inv.payments = inv.payments.filter((p) => String(p.refId) !== String(doc._id));
  if (inv.payments.length !== before) {
    inv.paidAmount = round2(inv.payments.reduce((s, p) => s + toNum(p.amount), 0));
    await inv.save();
  }
};

// ---------- shared payload parsing for create + update ----------
const parsePayload = async (req, type) => {
  const {
    customer, company, signature, items, additionalCharges, totalAmount: clientTotal,
    date, validUntil, placeOfSupply, notes, terms, reason, vehicleNo, transporter, refInvoiceId
  } = req.body;

  if (!Array.isArray(items) || items.length === 0) return { error: "Add at least one item" };
  if (!customer || !company) return { error: "Customer & Company required" };

  const gst = await gstOn(req.user._id, company);
  const { lines, error } = buildLines(items, { gst });
  if (error) return { error };

  const totals = computeTotals(lines, {
    additionalCharges, clientTotal, companyGst: company?.companyGST, placeOfSupply
  });

  let refInvoice;
  let refInvoiceDoc = null;
  if (isCredit(type) && refInvoiceId) {
    if (!isValidId(refInvoiceId)) return { error: "Invalid invoice reference" };
    refInvoiceDoc = await invoice.findOne({ _id: refInvoiceId, userId: req.user._id });
    if (!refInvoiceDoc) return { error: "Referenced invoice not found" };
    if (totals.totalAmount > round2(refInvoiceDoc.totalAmount) + 0.01) {
      return { error: `Amount cannot exceed the invoice total of ₹${refInvoiceDoc.totalAmount}` };
    }
    refInvoice = { invoiceId: refInvoiceDoc._id, invoiceNumber: refInvoiceDoc.invoiceNumber };
  }

  const data = {
    company: snapshotCompany({ ...company, gstEnabled: gst }),
    customer: snapshotCustomer(customer),
    signature: snapshotSignature(signature),
    items: lines,
    ...totals,
    date: date ? new Date(date) : new Date(),
    validUntil: validUntil ? new Date(validUntil) : undefined,
    placeOfSupply,
    notes, terms, reason, vehicleNo, transporter,
    refInvoice,
  };
  return { data, refInvoiceDoc };
};

// ================= CREATE =================
export const createDocument = async (req, res) => {
  try {
    const type = req.body.type;
    if (!DOCUMENT_TYPES.includes(type)) return fail(res, 400, "Unknown document type");

    const parsed = await parsePayload(req, type);
    if (parsed.error) return fail(res, 400, parsed.error);

    const doc = await documentModel.create({
      userId: req.user._id,
      type,
      docNumber: await nextDocNumber(req.user._id, type),
      status: DOC_STATUSES[type][0],
      ...parsed.data,
    });

    // credit notes reduce what the customer owes on the referenced invoice
    const adjust = req.body.adjustInvoice !== undefined ? !!req.body.adjustInvoice : type === "creditnote";
    let adjusted = 0;
    if (isCredit(type) && adjust && parsed.refInvoiceDoc) {
      adjusted = await applyCredit(parsed.refInvoiceDoc, doc);
    }

    // returned goods go back on the shelf (unless the user says otherwise)
    let stockWarnings = [];
    if (type === "salesreturn" && req.body.restock !== false) {
      const { moves, warnings } = await moveStock(req.user._id, doc.items, +1);
      stockWarnings = warnings;
      if (moves.length) { doc.stockMoves = moves; await doc.save(); }
    }

    res.status(201).json({ success: true, document: doc, adjusted, stockWarnings });
  } catch (error) {
    console.error("CREATE DOCUMENT ERROR 👉", error);
    fail(res, 500, error.message);
  }
};

// ================= LIST =================
export const listDocuments = async (req, res) => {
  try {
    const filter = { userId: req.user._id };
    if (req.query.type) {
      if (!DOCUMENT_TYPES.includes(req.query.type)) return fail(res, 400, "Unknown document type");
      filter.type = req.query.type;
    }
    const documents = await documentModel.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, documents });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// ================= NEXT NUMBER PREVIEW =================
export const previewNumber = async (req, res) => {
  try {
    const type = req.query.type;
    if (!DOCUMENT_TYPES.includes(type)) return fail(res, 400, "Unknown document type");
    res.status(200).json({ success: true, docNumber: await nextDocNumber(req.user._id, type) });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// ================= GET ONE =================
export const getDocument = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const doc = await documentModel.findOne({ _id: req.params.id, userId: req.user._id });
    if (!doc) return fail(res, 404, "Document not found");
    res.status(200).json({ success: true, document: doc });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// ================= UPDATE =================
export const updateDocument = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const doc = await documentModel.findOne({ _id: req.params.id, userId: req.user._id });
    if (!doc) return fail(res, 404, "Document not found");

    if (["converted", "cancelled"].includes(doc.status)) {
      return fail(res, 400, `A ${doc.status} document can no longer be edited`);
    }
    if (isCredit(doc.type)) {
      return fail(res, 400, "Issued credit notes and returns cannot be edited — cancel and create a new one");
    }

    const parsed = await parsePayload(req, doc.type);
    if (parsed.error) return fail(res, 400, parsed.error);

    Object.assign(doc, parsed.data);
    await doc.save();
    res.status(200).json({ success: true, document: doc });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// ================= STATUS =================
export const updateStatus = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const doc = await documentModel.findOne({ _id: req.params.id, userId: req.user._id });
    if (!doc) return fail(res, 404, "Document not found");

    const { status } = req.body;
    if (!DOC_STATUSES[doc.type].includes(status) || status === "converted") {
      return fail(res, 400, "That status is not valid for this document");
    }
    if (doc.status === "converted") return fail(res, 400, "This document has already been converted");
    if (doc.status === "cancelled") return fail(res, 400, "This document is cancelled");

    if (status === "cancelled" && isCredit(doc.type)) {
      await reverseCredit(doc);
      if (doc.stockMoves?.length) {
        await reverseMoves(doc.userId, doc.stockMoves, -1);
        doc.stockMoves = [];
      }
    }

    doc.status = status;
    await doc.save();
    res.status(200).json({ success: true, document: doc });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// ================= DELETE (drafts only) =================
export const deleteDocument = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const doc = await documentModel.findOne({ _id: req.params.id, userId: req.user._id });
    if (!doc) return fail(res, 404, "Document not found");
    if (doc.status !== "draft") return fail(res, 400, "Only drafts can be deleted — cancel it instead");

    await doc.deleteOne();
    res.status(200).json({ success: true, message: "Draft deleted" });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// ================= CONVERT =================
// quotation -> proforma | invoice, proforma -> invoice, challan -> invoice
const CONVERSIONS = {
  quotation: ["proforma", "invoice"],
  proforma: ["invoice"],
  challan: ["invoice"],
};

export const convertDocument = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const src = await documentModel.findOne({ _id: req.params.id, userId: req.user._id });
    if (!src) return fail(res, 404, "Document not found");

    const to = req.body.to;
    if (!CONVERSIONS[src.type]?.includes(to)) {
      return fail(res, 400, `A ${DOC_TYPES[src.type].label} cannot be converted to that`);
    }
    if (["converted", "cancelled", "rejected"].includes(src.status)) {
      return fail(res, 400, `A ${src.status} document cannot be converted`);
    }

    if (to === "invoice") await assertCanCreateInvoice(req.user._id);

    const plain = src.toObject();
    const copy = {
      company: plain.company, customer: plain.customer, signature: plain.signature,
      items: plain.items.map(({ _id, ...rest }) => rest),
      subTotal: plain.subTotal, cgst: plain.cgst, sgst: plain.sgst, igst: plain.igst,
      additionalCharges: plain.additionalCharges, totalAmount: plain.totalAmount,
      placeOfSupply: plain.placeOfSupply,
    };

    let created, number;
    if (to === "invoice") {
      const date = req.body.date ? new Date(req.body.date) : new Date();
      const due = req.body.dueDate ? new Date(req.body.dueDate) : new Date(date.getTime() + 15 * 86400000);
      number = await nextInvoiceNumber(req.user._id);
      created = await invoice.create({
        userId: req.user._id,
        invoiceNumber: number,
        ...copy,
        Remark: src.notes,
        terms: src.terms,
        date, dueDate: due,
      });
      const { moves } = await moveStock(req.user._id, copy.items, -1);
      if (moves.length) { created.stockMoves = moves; await created.save(); }
    } else {
      number = await nextDocNumber(req.user._id, "proforma");
      created = await documentModel.create({
        userId: req.user._id, type: "proforma", docNumber: number, status: "draft",
        ...copy, notes: src.notes, terms: src.terms,
        date: new Date(), validUntil: src.validUntil,
      });
    }

    src.status = "converted";
    src.convertedTo = { type: to, id: created._id, number };
    await src.save();

    res.status(201).json({ success: true, to, number, id: created._id });
  } catch (error) {
    if (error instanceof PlanError) return sendPlanError(res, error);
    console.error("CONVERT ERROR 👉", error);
    fail(res, 500, error.message);
  }
};

// ================= PDF =================
export const getDocumentPDF = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const doc = await documentModel.findOne({ _id: req.params.id, userId: req.user._id });
    if (!doc) return fail(res, 404, "Document not found");
    await generatePDF(doc, res, doc.type, { template: req.query.template, accent: req.query.accent });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

// ================= SHARE LINK =================
export const createShareLink = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const doc = await documentModel.findOne({ _id: req.params.id, userId: req.user._id });
    if (!doc) return fail(res, 404, "Document not found");

    if (!doc.shareToken) {
      doc.shareToken = newShareToken();
      await doc.save();
    }
    res.status(200).json({ success: true, token: doc.shareToken });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const revokeShareLink = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const doc = await documentModel.findOne({ _id: req.params.id, userId: req.user._id });
    if (!doc) return fail(res, 404, "Document not found");
    doc.shareToken = undefined;
    await doc.save();
    res.status(200).json({ success: true, message: "Link disabled" });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

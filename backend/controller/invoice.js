// controllers/invoiceController.js

import mongoose from "mongoose";
import invoice from "../models/invoice.js";
import Recurring, { FREQUENCIES } from "../models/recurring.js";
import { generatePDF } from "../utils/generatePDF.js";
import { toNum, round2, balanceOf } from "../utils/invoiceStatus.js";
import {
  buildLines, computeTotals, snapshotCompany, snapshotCustomer, snapshotSignature, newShareToken
} from "../utils/documentBuilder.js";
import { moveStock, reverseMoves } from "../utils/stock.js";
import { nextRunAfter } from "../utils/recurrence.js";
import { PlanError, assertCanCreateInvoice, assertFeature, sendPlanError } from "../utils/plans.js";

const isValidId = (id) => mongoose.isValidObjectId(id);

// ================= INVOICE NUMBER HELPER =================
export const nextInvoiceNumber = async (userId) => {
  const lastInvoice = await invoice.findOne({ userId }).sort({ createdAt: -1 });

  let nextNumber = 1;

  if (lastInvoice?.invoiceNumber) {
    const lastNumber = parseInt(lastInvoice.invoiceNumber.split("/").pop(), 10);
    nextNumber = Number.isFinite(lastNumber)
      ? lastNumber + 1
      : (await invoice.countDocuments({ userId })) + 1;
  }

  const year = new Date().getFullYear();
  return `INV/${year}/${String(nextNumber).padStart(4, "0")}`;
};

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/**
 * Validate a client payload and save the invoice (also moves stock).
 * Shared by the create endpoint, conversions and the recurring scheduler.
 */
export const issueInvoice = async (userId, body) => {
  const {
    customer, company, signature, items,
    totalAmount: clientTotal, additionalCharges,
    Receipt, Remark, terms, placeOfSupply, date, dueDate, amountReceived,
    recurringId
  } = body;

  // plan limit (does nothing until billing is switched on)
  await assertCanCreateInvoice(userId);

  if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, "Items required");
  if (!customer || !company) throw new HttpError(400, "Customer & Company required");

  const { lines, error } = buildLines(items);
  if (error) throw new HttpError(400, error);

  const totals = computeTotals(lines, {
    additionalCharges, clientTotal, companyGst: company?.companyGST, placeOfSupply
  });

  const invoiceDate = date ? new Date(date) : new Date();

  // optional payment taken at the time of billing
  const received = Math.min(Math.max(0, round2(amountReceived)), totals.totalAmount);
  const payments = received > 0
    ? [{ amount: received, method: Receipt || "Cash", date: invoiceDate, note: "Received with invoice" }]
    : [];

  const created = await invoice.create({
    userId,
    invoiceNumber: await nextInvoiceNumber(userId),
    company: snapshotCompany(company),
    customer: snapshotCustomer(customer),
    signature: snapshotSignature(signature),
    items: lines,
    ...totals,
    Receipt,
    Remark,
    terms,
    date: invoiceDate,
    dueDate: dueDate ? new Date(dueDate) : undefined,
    placeOfSupply,
    payments,
    paidAmount: received,
    recurringId,
  });

  // goods leave the shop: take them out of stock (only items that track stock)
  const { moves, warnings } = await moveStock(userId, lines, -1);
  if (moves.length) {
    created.stockMoves = moves;
    await created.save();
  }

  return { invoice: created, stockWarnings: warnings };
};

// ================= CREATE INVOICE =================
export const createInvoice = async (req, res) => {
  try {
    const userId = req.user._id;
    if (req.body.recurring) await assertFeature(userId, "recurring");
    const { invoice: created, stockWarnings } = await issueInvoice(userId, req.body);

    // "repeat this invoice" — schedule the next one
    let recurring = null;
    const rec = req.body.recurring;
    if (rec && FREQUENCIES.includes(rec.frequency)) {
      const { date, dueDate, amountReceived, recurring: _skip, ...template } = req.body;
      const next = nextRunAfter(created.date, rec.frequency);
      const end = rec.endDate ? new Date(rec.endDate) : undefined;
      const dueDays = dueDate && date
        ? Math.max(0, Math.round((new Date(dueDate) - new Date(date)) / 86400000))
        : toNum(rec.dueDays, 15);

      recurring = await Recurring.create({
        userId,
        title: rec.title || `${created.customer?.name} · ${rec.frequency}`,
        customerName: created.customer?.name,
        amount: created.totalAmount,
        template,
        frequency: rec.frequency,
        dueDays,
        nextRunDate: next,
        endDate: end,
        active: !end || next <= end,
        emailCustomer: !!rec.emailCustomer,
        lastRunAt: created.date,
        lastInvoiceNumber: created.invoiceNumber,
        generatedCount: 1,
      });
      created.recurringId = recurring._id;
      await created.save();
    }

    res.status(201).json({
      success: true,
      invoice: created,
      stockWarnings,
      recurring: recurring ? { id: recurring._id, nextRunDate: recurring.nextRunDate } : null,
    });

  } catch (error) {
    if (error instanceof PlanError) return sendPlanError(res, error);
    if (error instanceof HttpError) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    console.error("CREATE INVOICE ERROR 👉", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


// ================= GENERATE INVOICE NUMBER =================
export const generateInvoiceNumber = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      invoiceNumber: await nextInvoiceNumber(req.user._id)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ================= GET INVOICE PDF =================
export const getInvoicePDF = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: "Invalid invoice id" });
    }

    // scoped to the logged-in user so nobody can download another user's invoice
    const data = await invoice.findOne({ _id: req.params.id, userId: req.user._id });

    if (!data) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    await generatePDF(data, res, "invoice", { template: req.query.template, accent: req.query.accent });

  } catch (error) {
    console.error("PDF ERROR 👉", error);

    res.status(500).json({
      message: error.message
    });
  }
};


// ================= GET ALL INVOICES =================
export const Findinvoice = async (req, res) => {
  try {
    const Invoices = await invoice.find({ userId: req.user._id }).sort({ createdAt: -1 });

    res.status(200).json({
      message: "fetch invoice data",
      success: true,
      Invoices
    });

  } catch (error) {
    console.error("FETCH INVOICE ERROR 👉", error);

    res.status(500).json({
      message: "error to fetch",
      success: false,
    });
  }
};

// ================= GET ONE INVOICE =================
export const getInvoiceById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid invoice id" });
    }

    const found = await invoice.findOne({ _id: req.params.id, userId: req.user._id });
    if (!found) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }

    res.status(200).json({ success: true, invoice: found });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ================= RECORD A PAYMENT =================
export const recordPayment = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid invoice id" });
    }

    const found = await invoice.findOne({ _id: req.params.id, userId: req.user._id });
    if (!found) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }
    if (found.status === "cancelled") {
      return res.status(400).json({ success: false, message: "Cancelled invoices cannot receive payments" });
    }

    const { method, date, note } = req.body;
    const amount = round2(req.body.amount);
    const balance = balanceOf(found);

    if (!(amount > 0)) {
      return res.status(400).json({ success: false, message: "Enter a valid amount" });
    }
    if (amount > balance) {
      return res.status(400).json({
        success: false,
        message: `Amount exceeds the outstanding balance of ₹${balance}`
      });
    }

    found.payments.push({
      amount,
      method: method || "Cash",
      date: date ? new Date(date) : new Date(),
      note
    });
    found.paidAmount = round2(toNum(found.paidAmount) + amount);

    await found.save();

    res.status(200).json({
      success: true,
      message: "Payment recorded",
      invoice: found
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ================= CANCEL AN INVOICE =================
// GST rules want an unbroken number series, so invoices are cancelled, not deleted.
export const cancelInvoice = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid invoice id" });
    }

    const found = await invoice.findOne({ _id: req.params.id, userId: req.user._id });
    if (!found) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }
    if (found.status === "cancelled") {
      return res.status(400).json({ success: false, message: "Invoice is already cancelled" });
    }

    // the goods are back on the shelf
    if (found.stockMoves?.length) {
      await reverseMoves(found.userId, found.stockMoves, +1);
      found.stockMoves = [];
    }

    found.status = "cancelled";
    found.cancelledAt = new Date();
    await found.save();

    res.status(200).json({
      success: true,
      message: "Invoice cancelled",
      invoice: found
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ================= SHARE LINK =================
// A private, unguessable link lets a customer view / download the invoice
// without an account (WhatsApp, email, etc.). It can be switched off again.
export const createShareLink = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid invoice id" });
    }
    const found = await invoice.findOne({ _id: req.params.id, userId: req.user._id });
    if (!found) return res.status(404).json({ success: false, message: "Invoice not found" });

    if (!found.shareToken) {
      found.shareToken = newShareToken();
      await found.save();
    }
    res.status(200).json({ success: true, token: found.shareToken });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const revokeShareLink = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid invoice id" });
    }
    const found = await invoice.findOne({ _id: req.params.id, userId: req.user._id });
    if (!found) return res.status(404).json({ success: false, message: "Invoice not found" });

    found.shareToken = undefined;
    await found.save();
    res.status(200).json({ success: true, message: "Link disabled" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// controllers/invoiceController.js

import mongoose from "mongoose";
import invoice from "../models/invoice.js";
import Recurring, { FREQUENCIES } from "../models/recurring.js";
import { generatePDF } from "../utils/generatePDF.js";
import { toNum, round2, balanceOf } from "../utils/invoiceStatus.js";
import {
  gstOn, buildLines, computeTotals, snapshotCompany, snapshotCustomer, snapshotSignature, newShareToken
} from "../utils/documentBuilder.js";
import { moveStock, reverseMoves } from "../utils/stock.js";
import { daysUntilDue } from "../utils/reminders.js";
import { nextRunAfter } from "../utils/recurrence.js";
import { PlanError, assertCanCreateInvoice, assertFeature, sendPlanError } from "../utils/plans.js";
import { normalisePayments, receiptLabel } from "../utils/counterTools.js";

const isValidId = (id) => mongoose.isValidObjectId(id);

// ================= INVOICE NUMBER HELPER =================
export const nextInvoiceNumber = async (userId) => {
  const lastInvoice = await invoice.findOne({ userId, isDemo: { $ne: true } }).sort({ createdAt: -1 });

  let nextNumber = 1;

  if (lastInvoice?.invoiceNumber) {
    const lastNumber = parseInt(lastInvoice.invoiceNumber.split("/").pop(), 10);
    nextNumber = Number.isFinite(lastNumber)
      ? lastNumber + 1
      : (await invoice.countDocuments({ userId, isDemo: { $ne: true } })) + 1;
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

  const gst = await gstOn(userId, company);
  const { lines, error } = buildLines(items, { gst });
  if (error) throw new HttpError(400, error);

  const totals = computeTotals(lines, {
    additionalCharges, clientTotal, companyGst: company?.companyGST, placeOfSupply
  });

  const invoiceDate = date ? new Date(date) : new Date();

  // optional payment taken at the time of billing. A bill can be paid in parts (split payment: some cash, some card...),
  // sent as a list of payments; otherwise a single amountReceived is recorded as before.
  const split = normalisePayments(body.payments, totals.totalAmount, invoiceDate);
  const received = split.length
    ? round2(split.reduce((s, p) => s + p.amount, 0))
    : Math.min(Math.max(0, round2(amountReceived)), totals.totalAmount);
  const payments = split.length
    ? split
    : received > 0
      ? [{ amount: received, method: Receipt || "Cash", date: invoiceDate, note: "Received with invoice" }]
      : [];

  const created = await invoice.create({
    userId,
    invoiceNumber: await nextInvoiceNumber(userId),
    company: snapshotCompany({ ...company, gstEnabled: gst }),
    customer: snapshotCustomer(customer),
    signature: snapshotSignature(signature),
    items: lines,
    ...totals,
    Receipt: split.length > 1 ? receiptLabel(split) : Receipt,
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

// ================= FOLLOW-UPS =================
// Who should be chased today: overdue, due today, or due within the next few days.
// The app shows them as a list with a one-tap WhatsApp button, so the owner never has to remember.
export const getFollowups = async (req, res) => {
  try {
    const now = new Date();
    const within = Math.max(0, Math.min(14, Number(req.query.days) || 3));
    const open = await invoice.find({
      userId: req.user._id,
      status: { $ne: "cancelled" },
      isDemo: { $ne: true },
      dueDate: { $lte: new Date(now.getTime() + (within + 1) * 86400000) },
      $expr: { $lt: ["$paidAmount", "$totalAmount"] },
    }).sort({ dueDate: 1 }).limit(60);

    const items = [];
    for (const inv of open) {
      const balance = balanceOf(inv);
      if (balance <= 0) continue;
      if (!inv.shareToken) { inv.shareToken = newShareToken(); await inv.save(); }
      items.push({
        _id: inv._id,
        invoiceNumber: inv.invoiceNumber,
        customerName: inv.customer?.name || "",
        phone: inv.customer?.phone || "",
        email: inv.customer?.customerEmail || "",
        dueDate: inv.dueDate,
        daysLeft: daysUntilDue(inv.dueDate, now),        // negative = days overdue
        balance,
        totalAmount: inv.totalAmount,
        remindersSent: inv.remindersSent || 0,
        companyName: inv.company?.name || "",
        shareToken: inv.shareToken,
      });
    }
    // most late first
    items.sort((a, b) => a.daysLeft - b.daysLeft);
    const overdueTotal = items.filter((i) => i.daysLeft < 0).reduce((s, i) => s + i.balance, 0);
    res.status(200).json({ success: true, items, overdueTotal: round2(overdueTotal) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

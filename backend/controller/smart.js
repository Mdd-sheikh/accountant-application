// "Smart" features: late-payer scores, cash-flow forecast, natural-language search, error checks
// and invoice-from-message/photo. Everything is scoped to the signed-in account (req.user._id).

import mongoose from "mongoose";
import invoice from "../models/invoice.js";
import companymodel from "../models/company.js";
import { Customer } from "../models/customer.js";
import { Item } from "../models/item.js";
import { computeRisk, riskMessage, customerKey } from "../utils/smartRisk.js";
import { buildForecast } from "../utils/smartForecast.js";
import { parseQuery, buildFilter, sortFor } from "../utils/smartSearch.js";
import { checkDraft, scanInvoices } from "../utils/invoiceChecks.js";
import { EXPENSE_CATEGORIES } from "../models/expense.js";
import { aiConfigured, aiProvider, readInvoiceWithAI, readExpenseWithAI } from "../utils/ai.js";
import { heuristicParse, matchDraft, sanitizeDraft } from "../utils/invoiceParse.js";
import { PlanError, assertFeature, sendPlanError } from "../utils/plans.js";
import { round2 } from "../utils/invoiceStatus.js";

const isId = (id) => mongoose.isValidObjectId(id);
const FIELDS = "invoiceNumber customer date dueDate totalAmount paidAmount payments status createdAt";
const loadInvoices = (userId, limit = 5000) => invoice.find({ userId }).select(FIELDS).sort({ date: -1 }).limit(limit).lean();

// ============ GET /api/smart/risk  (?customerId=… for one customer) ============
export const getRisk = async (req, res) => {
  try {
    const all = computeRisk(await loadInvoices(req.user._id));
    const { customerId } = req.query;
    if (customerId) {
      const r = all.find((x) => x.customerId === String(customerId)) || null;
      return res.status(200).json({ success: true, risk: r, message: riskMessage(r) });
    }
    res.status(200).json({ success: true, customers: all });
  } catch (error) {
    console.error("SMART RISK ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Could not work out payment scores" });
  }
};

// ============ GET /api/smart/forecast ============
export const getForecast = async (req, res) => {
  try {
    await assertFeature(req.user._id, "insights");
    const invoices = await loadInvoices(req.user._id);
    const risk = computeRisk(invoices);
    const forecast = buildForecast(invoices, risk);
    res.status(200).json({ success: true, ...forecast, risky: risk.filter((r) => r.level === "risky" && r.outstanding > 0).slice(0, 5) });
  } catch (error) {
    if (error instanceof PlanError) return sendPlanError(res, error);
    console.error("SMART FORECAST ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Could not build the forecast" });
  }
};

// ============ GET /api/smart/search?q=…  (GET so read-only team members can search too) ============
export const searchInvoices = async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    if (q.length < 2) return res.status(400).json({ success: false, message: "Type what you are looking for" });

    const now = new Date();
    const spec = parseQuery(q, now);
    const filter = buildFilter(spec, req.user._id, now);
    const [rows, sums] = await Promise.all([
      invoice.find(filter).select("invoiceNumber customer.name customer.customerId date dueDate totalAmount paidAmount status").sort(sortFor(spec)).limit(spec.limit),
      invoice.aggregate([{ $match: filter }, { $group: { _id: null, count: { $sum: 1 }, total: { $sum: "$totalAmount" }, paid: { $sum: { $ifNull: ["$paidAmount", 0] } } } }]),
    ]);
    const s = sums[0] || { count: 0, total: 0, paid: 0 };
    res.status(200).json({
      success: true, chips: spec.chips, interpretation: spec,
      count: s.count, total: round2(s.total), balance: round2(Math.max(0, s.total - s.paid)),
      invoices: rows,
    });
  } catch (error) {
    console.error("SMART SEARCH ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Search failed" });
  }
};

// ============ POST /api/smart/check  (an invoice that is being written) ============
export const checkInvoice = async (req, res) => {
  try {
    const b = req.body || {};
    const userId = req.user._id;
    const [customer, company, catalogue] = await Promise.all([
      isId(b.customerId) ? Customer.findOne({ _id: b.customerId, userId }).lean() : null,
      isId(b.companyId) ? companymodel.findOne({ _id: b.companyId, userId }).lean() : null,
      Item.find({ userId }).select("name gstRate").limit(2000).lean(),
    ]);

    const clash = [];
    if (b.number) clash.push({ invoiceNumber: String(b.number).slice(0, 60) });
    if (customer) clash.push({ "customer.customerId": customer._id });
    const others = clash.length
      ? await invoice.find({ userId, $or: clash }).select("invoiceNumber customer date totalAmount status").sort({ date: -1 }).limit(60).lean()
      : [];

    const draft = {
      type: String(b.type || "invoice"), editingId: b.editingId, number: String(b.number || "").slice(0, 60),
      date: b.date, dueDate: b.dueDate, placeOfSupply: String(b.placeOfSupply || "").slice(0, 60),
      additionalCharges: b.additionalCharges,
      items: (Array.isArray(b.items) ? b.items : []).slice(0, 100).map((i) => ({
        name: String(i.name || "").slice(0, 120), quantity: i.quantity, price: i.price, discount: i.discount, gstRate: i.gstRate, hsnCode: String(i.hsnCode || "").slice(0, 10),
      })),
    };
    res.status(200).json({ success: true, issues: checkDraft({ draft, customer, company, others, catalogue }) });
  } catch (error) {
    console.error("SMART CHECK ERROR 👉", error.message);
    res.status(200).json({ success: true, issues: [] });       // a failed check must never get in the way of invoicing
  }
};

// ============ GET /api/smart/health  (scan saved invoices for mistakes) ============
export const scanHealth = async (req, res) => {
  try {
    await assertFeature(req.user._id, "insights");
    const rows = await invoice.find({ userId: req.user._id })
      .select("invoiceNumber customer company.gst date totalAmount paidAmount subTotal cgst sgst igst additionalCharges placeOfSupply items.name items.gstRate items.taxAmount status")
      .sort({ date: -1 }).limit(1000).lean();
    const issues = scanInvoices(rows);
    res.status(200).json({
      success: true, scanned: rows.length,
      errors: issues.filter((i) => i.severity === "error").length,
      warnings: issues.filter((i) => i.severity === "warn").length,
      issues: issues.slice(0, 200),
    });
  } catch (error) {
    if (error instanceof PlanError) return sendPlanError(res, error);
    console.error("SMART HEALTH ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Could not scan the invoices" });
  }
};

// ============ POST /api/smart/parse-invoice  (multipart: text, file) ============
// A small per-account daily cap keeps AI spend bounded.
const usage = new Map();
const dailyCap = () => Number(process.env.AI_DAILY_LIMIT) || 50;
export const useQuota = (userId) => {
  const key = `${userId}:${new Date().toISOString().slice(0, 10)}`;
  const n = (usage.get(key) || 0) + 1;
  if (usage.size > 5000) usage.clear();
  usage.set(key, n);
  return n <= dailyCap();
};

export const parseInvoice = async (req, res) => {
  try {
    await assertFeature(req.user._id, "ai");
    const isAudio = /^audio\//i.test(req.file?.mimetype || "");
    if (isAudio) await assertFeature(req.user._id, "voice");       // speaking an invoice is Premium only

    const text = String(req.body.text || "").trim().slice(0, 8000);
    const file = req.file;
    if (!text && !file) return res.status(400).json({ success: false, message: "Paste the message or add a photo of the bill" });
    if (text && !file && text.length < 6) return res.status(400).json({ success: false, message: "That is too short to read. Paste the full message." });
    if (!useQuota(req.user._id)) return res.status(429).json({ success: false, message: "You've reached today's limit for reading invoices. Try again tomorrow." });

    if (isAudio && aiProvider() !== "gemini") {
      return res.status(501).json({ success: false, code: "AI_NOT_CONFIGURED", message: "Voice needs the Gemini AI key (GEMINI_API_KEY) on the server. You can still type or paste the message." });
    }

    let raw, mode = "ai", note = "";
    if (aiConfigured()) {
      try {
        raw = await readInvoiceWithAI({ text, file });
      } catch (err) {
        console.error("SMART PARSE AI ERROR 👉", err.providerStatus || "", err.message);
        if (file) return res.status(502).json({ success: false, code: "AI_FAILED", message: "We couldn't read that right now. Try a clearer photo or a shorter recording, or paste the text instead." });
        raw = heuristicParse(text); mode = "basic"; note = "The AI was unavailable, so the basic reader was used. Please check every line.";
      }
    } else if (file) {
      return res.status(501).json({ success: false, code: "AI_NOT_CONFIGURED", message: "Reading photos and PDFs needs an AI key (GEMINI_API_KEY or ANTHROPIC_API_KEY) on the server. You can still paste the message as text." });
    } else {
      raw = heuristicParse(text); mode = "basic"; note = "Basic reader used (the AI is not set up on this server), so please check every line.";
    }

    const [customers, catalogue] = await Promise.all([
      Customer.find({ userId: req.user._id }).select("name phone gstNumber").limit(3000).lean(),
      Item.find({ userId: req.user._id }).select("name price gstRate hsnCode unit").limit(3000).lean(),
    ]);
    const draft = matchDraft(sanitizeDraft(raw), customers, catalogue);
    if (!draft.items.length) return res.status(422).json({ success: false, message: "We couldn't find any items in that. Try listing them like “2 x Widget @ 500”." });

    res.status(200).json({ success: true, mode, note, draft });
  } catch (error) {
    if (error instanceof PlanError) return sendPlanError(res, error);
    console.error("SMART PARSE ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Something went wrong while reading the invoice" });
  }
};

export { customerKey };

// ================= photo of a bill → expense =================
// Reads a bill or receipt you PAID and returns the fields for the expense form. Nothing is saved:
// the person looks it over and taps Save.
const money = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };

export const scanExpense = async (req, res) => {
  try {
    await assertFeature(req.user._id, "scan");
    const file = req.file;
    if (!file) return res.status(400).json({ success: false, message: "Add a photo of the bill" });
    if (/^audio\//i.test(file.mimetype)) return res.status(400).json({ success: false, message: "Please upload a photo or PDF of the bill" });
    if (!aiConfigured()) return res.status(501).json({ success: false, code: "AI_NOT_CONFIGURED", message: "Reading bills needs an AI key (GEMINI_API_KEY or ANTHROPIC_API_KEY) on the server. You can still type the expense in." });
    if (!useQuota(req.user._id)) return res.status(429).json({ success: false, message: "You've reached today's limit for reading bills. Try again tomorrow." });

    let raw;
    try {
      raw = await readExpenseWithAI({ file });
    } catch (err) {
      console.error("SCAN EXPENSE AI ERROR 👉", err.providerStatus || "", err.message);
      return res.status(502).json({ success: false, code: "AI_FAILED", message: "We couldn't read that bill. Try a clearer, well-lit photo, or type the expense in." });
    }

    // work out the pre-GST amount and the rate from whatever was printed
    const total = money(raw.totalAmount);
    let rate = money(raw.gstRate);
    let amount = money(raw.amount);
    const gstAmt = money(raw.gstAmount);
    if (amount == null && total != null) {
      if (rate == null && gstAmt != null && total - gstAmt > 0) rate = Math.round((gstAmt / (total - gstAmt)) * 1000) / 10;
      amount = rate ? Math.round((total / (1 + rate / 100)) * 100) / 100 : total;
    }
    if (amount == null || !(amount > 0)) return res.status(422).json({ success: false, message: "We couldn't find the amount on that bill. Please type it in." });
    if (rate == null) rate = gstAmt != null && amount > 0 ? Math.round((gstAmt / amount) * 1000) / 10 : 0;
    const SLABS = [0, 0.25, 3, 5, 12, 18, 28];
    const snapped = SLABS.reduce((a, b) => (Math.abs(b - rate) < Math.abs(a - rate) ? b : a), 0);
    if (Math.abs(snapped - rate) <= 1) rate = snapped;

    const d = raw.date && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) && !Number.isNaN(new Date(raw.date).getTime()) ? raw.date : "";
    const modes = ["Cash", "UPI", "Card", "Bank Transfer", "Cheque", "Other"];
    const mode = modes.find((m) => m.toLowerCase() === String(raw.paymentMode || "").toLowerCase());

    res.status(200).json({
      success: true,
      expense: {
        vendor: String(raw.vendor || "").slice(0, 120),
        billNumber: String(raw.billNumber || "").slice(0, 60),
        description: String(raw.description || "").slice(0, 300),
        date: d,
        amount, gstRate: rate,
        category: EXPENSE_CATEGORIES.includes(raw.category) ? raw.category : "Other",
        paymentMode: mode || "",
      },
    });
  } catch (error) {
    if (error instanceof PlanError) return sendPlanError(res, error);
    console.error("SCAN EXPENSE ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Something went wrong while reading the bill" });
  }
};


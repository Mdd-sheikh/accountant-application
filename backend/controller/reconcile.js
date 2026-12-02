// Bank statement → payments. The owner uploads a statement (CSV); money that came in is matched to open invoices
// by invoice number in the narration, the exact balance, and the customer's name. Nothing is recorded until the
// owner confirms the suggestions.

import mongoose from "mongoose";
import invoice from "../models/invoice.js";
import { balanceOf, round2, toNum } from "../utils/invoiceStatus.js";
import { PlanError, assertFeature, sendPlanError } from "../utils/plans.js";

const squash = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const words = (s) => String(s || "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
const sameMoney = (a, b) => Math.abs(round2(a) - round2(b)) < 0.01;

const MAX_ROWS = 500;

// POST /invoice/reconcile/match   { rows: [{ date, description, amount, ref }] }   (money received only)
export const matchStatement = async (req, res) => {
  try {
    await assertFeature(req.user._id, "bank");
    const rows = Array.isArray(req.body.rows) ? req.body.rows.slice(0, MAX_ROWS) : [];
    if (!rows.length) return res.status(400).json({ success: false, message: "No payments were found in that file." });

    const open = await invoice.find({
      userId: req.user._id,
      status: { $ne: "cancelled" },
      isDemo: { $ne: true },
      $expr: { $lt: ["$paidAmount", "$totalAmount"] },
    }).select("invoiceNumber customer totalAmount paidAmount dueDate date").limit(1000);

    const pool = open.map((inv) => ({
      id: String(inv._id),
      number: inv.invoiceNumber,
      numberKey: squash(inv.invoiceNumber),
      // the digits at the end ("INV-2025-0042" -> "0042") are often all a customer types in a UPI note
      tail: (String(inv.invoiceNumber).match(/(\d{3,})\s*$/) || [])[1] || "",
      customer: inv.customer?.name || "",
      nameWords: words(inv.customer?.name),
      balance: balanceOf(inv),
      total: round2(inv.totalAmount),
      due: inv.dueDate,
    }));
    const left = new Map(pool.map((p) => [p.id, p.balance]));        // balance still unclaimed by an earlier row

    const out = rows.map((r, index) => {
      const amount = round2(toNum(r.amount));
      const text = squash(`${r.description || ""} ${r.ref || ""}`);
      const descWords = new Set(words(r.description));
      const scored = [];

      for (const p of pool) {
        if (!(amount > 0) || amount > (left.get(p.id) ?? 0) + 0.01) continue;      // cannot pay more than is owed
        let score = 0;
        const why = [];
        if (p.numberKey && text.includes(p.numberKey)) { score += 4; why.push("invoice number in the narration"); }
        else if (p.tail && p.tail.length >= 3 && text.includes(squash(p.tail)) && text.length < 400) { score += 1.5; why.push("invoice number digits in the narration"); }
        if (sameMoney(amount, left.get(p.id))) { score += 2; why.push("amount equals the balance"); }
        else if (sameMoney(amount, p.total)) { score += 1; why.push("amount equals the invoice total"); }
        if (p.nameWords.some((w) => descWords.has(w))) { score += 2; why.push("customer name in the narration"); }
        if (score > 0) scored.push({ ...p, score, why });
      }
      scored.sort((a, b) => b.score - a.score || (a.due ? new Date(a.due) : 0) - (b.due ? new Date(b.due) : 0));

      const best = scored[0];
      const runnerUp = scored[1];
      // sure enough to tick the box for the owner: a strong signal, and no other invoice that looks just as good
      const confident = !!best && best.score >= 4 && (!runnerUp || runnerUp.score < best.score);
      const suggested = !!best && best.score >= 2;
      if (confident) left.set(best.id, round2(left.get(best.id) - amount));

      return {
        index,
        confident,
        best: suggested ? { invoiceId: best.id, invoiceNumber: best.number, customer: best.customer, balance: best.balance, why: best.why } : null,
        candidates: scored.slice(0, 5).map((c) => ({ invoiceId: c.id, invoiceNumber: c.number, customer: c.customer, balance: c.balance })),
      };
    });

    // a short list the owner can pick from when nothing matched
    const choices = pool.slice(0, 300).map((p) => ({ invoiceId: p.id, invoiceNumber: p.number, customer: p.customer, balance: p.balance }));
    res.status(200).json({ success: true, matches: out, choices });
  } catch (error) {
    if (error instanceof PlanError) return sendPlanError(res, error);
    console.error("RECONCILE MATCH ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Could not read that statement. Please try again." });
  }
};

// POST /invoice/reconcile/apply   { items: [{ invoiceId, amount, date, description, key }] }
export const applyStatement = async (req, res) => {
  try {
    await assertFeature(req.user._id, "bank");
    const items = Array.isArray(req.body.items) ? req.body.items.slice(0, MAX_ROWS) : [];
    if (!items.length) return res.status(400).json({ success: false, message: "Nothing selected." });

    let recorded = 0, skipped = 0, total = 0;
    const problems = [];

    for (const it of items) {
      if (!mongoose.isValidObjectId(it.invoiceId)) { skipped += 1; continue; }
      const inv = await invoice.findOne({ _id: it.invoiceId, userId: req.user._id });
      if (!inv || inv.status === "cancelled") { skipped += 1; continue; }

      const amount = round2(toNum(it.amount));
      const tag = `bank:${String(it.key || `${it.date}|${amount}`).slice(0, 60)}`;
      if (inv.payments.some((p) => String(p.note || "").includes(tag))) { skipped += 1; continue; }     // uploaded before

      if (!(amount > 0) || amount > balanceOf(inv) + 0.01) {
        problems.push(`${inv.invoiceNumber}: ₹${amount} is more than the balance`);
        skipped += 1;
        continue;
      }
      const when = it.date ? new Date(it.date) : new Date();
      inv.payments.push({
        amount: Math.min(amount, balanceOf(inv)),
        method: "Bank Transfer",
        date: Number.isNaN(when.getTime()) ? new Date() : when,
        note: `${String(it.description || "Bank statement").slice(0, 120)} [${tag}]`.slice(0, 200),
      });
      inv.paidAmount = round2(toNum(inv.paidAmount) + Math.min(amount, balanceOf(inv)));
      await inv.save();
      recorded += 1;
      total += amount;
    }

    res.status(200).json({
      success: true,
      recorded, skipped, total: round2(total), problems,
      message: recorded ? `Recorded ${recorded} payment${recorded === 1 ? "" : "s"}` : "No payments were recorded",
    });
  } catch (error) {
    if (error instanceof PlanError) return sendPlanError(res, error);
    console.error("RECONCILE APPLY ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Could not record the payments. Please try again." });
  }
};

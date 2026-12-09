// Counter billing helpers. Everything here is pure (no database), so it can be tested on its own.
//
//   normalisePayments  checks the payments sent with a counter bill (split payment: part cash, part card, ...)
//   buildCounterSummary  the "day report" / cash register close for a list of counter bills
//   popularItems  what sells most at the counter, from a list of bills

import { toNum, round2 } from "./invoiceStatus.js";

export const COUNTER_TAG = "Counter bill";            // every counter bill's Remark starts with this
const METHODS = ["Cash", "UPI", "Card", "Bank", "Cheque", "Other"];
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** "cash" -> "Cash", anything unknown -> "Other". */
export const cleanMethod = (m) => {
  const wanted = String(m || "").trim().toLowerCase();
  return METHODS.find((x) => x.toLowerCase() === wanted) || (wanted ? "Other" : "Cash");
};

/**
 * The payments that came with a bill, made safe: each has a positive amount and a known method,
 * and together they never add up to more than the bill. Returns [] when nothing usable was sent.
 */
export const normalisePayments = (payments, total, date = new Date()) => {
  if (!Array.isArray(payments)) return [];
  let left = round2(toNum(total));
  const out = [];
  for (const p of payments) {
    if (left <= 0) break;
    const amount = round2(toNum(p?.amount));
    if (!(amount > 0)) continue;
    const take = Math.min(amount, left);
    const note = String(p?.note ?? "").trim().slice(0, 120);           // for example the approval code printed by the card machine
    out.push({ amount: take, method: cleanMethod(p.method), date, note: note || "Received at the counter" });
    left = round2(left - take);
  }
  return out;
};

/** "Cash", "Cash + Card" ... the label shown for how a bill was paid. */
export const receiptLabel = (payments) => {
  const methods = [...new Set((payments || []).map((p) => p.method))];
  if (methods.length === 0) return "";
  return methods.length === 1 ? methods[0] : methods.join(" + ");
};

// ---------------------------------------------------------------- day report

/** The start and end (exclusive) of one calendar day in India, as real dates. `date` is "YYYY-MM-DD". */
export const istDayRange = (date) => {
  const from = new Date(`${date}T00:00:00+05:30`);
  return { from, to: new Date(from.getTime() + 24 * 60 * 60 * 1000) };
};

/** Today's date in India as "YYYY-MM-DD". */
export const istToday = (now = Date.now()) => new Date(now + IST_OFFSET_MS).toISOString().slice(0, 10);

const istHour = (t) => new Date(new Date(t).getTime() + IST_OFFSET_MS).getUTCHours();

/**
 * The day report. `bills` are the counter bills of one day (any status). Cancelled bills are counted
 * but left out of every amount.
 */
export const buildCounterSummary = (bills = [], { date = "" } = {}) => {
  const active = bills.filter((b) => b.status !== "cancelled");
  const cancelled = bills.length - active.length;

  let gross = 0, discount = 0, subTotal = 0, cgst = 0, sgst = 0, igst = 0, charges = 0, total = 0, collected = 0, units = 0;
  const method = new Map();
  const hours = new Map();
  const sold = new Map();

  for (const b of active) {
    const t = round2(toNum(b.totalAmount));
    const paid = round2(toNum(b.paidAmount));
    total += t; collected += paid;
    subTotal += toNum(b.subTotal); cgst += toNum(b.cgst); sgst += toNum(b.sgst); igst += toNum(b.igst); charges += toNum(b.additionalCharges);

    for (const l of b.items || []) {
      const qty = toNum(l.quantity);
      gross += qty * toNum(l.price);
      discount += toNum(l.discount);
      units += qty;
      const key = String(l.name || "").trim().toLowerCase();
      if (!key) continue;
      const row = sold.get(key) || { name: String(l.name).trim(), qty: 0, amount: 0 };
      row.qty += qty; row.amount += toNum(l.total) || toNum(l.taxable);
      sold.set(key, row);
    }

    // how it was paid: the recorded payments, grouped by method
    for (const p of b.payments || []) {
      const m = cleanMethod(p.method);
      const row = method.get(m) || { method: m, amount: 0, count: 0 };
      row.amount += toNum(p.amount); row.count += 1;
      method.set(m, row);
    }

    const h = istHour(b.createdAt || b.date);
    const hr = hours.get(h) || { hour: h, bills: 0, amount: 0 };
    hr.bills += 1; hr.amount += t;
    hours.set(h, hr);
  }

  const times = active.map((b) => new Date(b.createdAt || b.date).getTime()).filter(Number.isFinite);
  const tax = round2(cgst + sgst + igst);

  return {
    date,
    bills: active.length,
    cancelled,
    units: round2(units),
    gross: round2(gross),
    discount: round2(discount),
    subTotal: round2(subTotal),
    tax: { cgst: round2(cgst), sgst: round2(sgst), igst: round2(igst), total: tax },
    charges: round2(charges),
    total: round2(total),
    collected: round2(collected),
    pending: round2(Math.max(0, total - collected)),
    average: active.length ? round2(total / active.length) : 0,
    byMethod: [...method.values()].map((r) => ({ ...r, amount: round2(r.amount) })).sort((a, b) => b.amount - a.amount),
    byHour: [...hours.values()].map((r) => ({ ...r, amount: round2(r.amount) })).sort((a, b) => a.hour - b.hour),
    topItems: [...sold.values()].map((r) => ({ ...r, qty: round2(r.qty), amount: round2(r.amount) })).sort((a, b) => b.qty - a.qty || b.amount - a.amount).slice(0, 8),
    firstBillAt: times.length ? new Date(Math.min(...times)).toISOString() : null,
    lastBillAt: times.length ? new Date(Math.max(...times)).toISOString() : null,
  };
};

// ---------------------------------------------------------------- popular items

/** The items that sold the most (by quantity) across these bills. */
export const popularItems = (bills = [], limit = 12) => {
  const sold = new Map();
  for (const b of bills) {
    if (b.status === "cancelled") continue;
    for (const l of b.items || []) {
      const key = String(l.name || "").trim().toLowerCase();
      if (!key) continue;
      const row = sold.get(key) || { name: String(l.name).trim(), qty: 0, bills: 0 };
      row.qty += toNum(l.quantity); row.bills += 1;
      sold.set(key, row);
    }
  }
  return [...sold.values()].map((r) => ({ ...r, qty: round2(r.qty) })).sort((a, b) => b.qty - a.qty || b.bills - a.bills).slice(0, limit);
};

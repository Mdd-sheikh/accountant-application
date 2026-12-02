// "Ask your books": plain-language questions about the business. The numbers are worked out here from the
// account's own records (never by the AI), and the AI only phrases an answer from them. When no AI key is set,
// a simple rule-based answerer covers the common questions.

import invoice from "../models/invoice.js";
import { Expense } from "../models/expense.js";
import Purchase from "../models/purchase.js";
import { balanceOf, round2, toNum } from "./invoiceStatus.js";
import { istDayStart } from "./digest.js";

const DAY = 86400000;
const monthKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`; };
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const fyStart = (d) => new Date(d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1, 3, 1);
const sum = (arr, fn) => round2(arr.reduce((s, x) => s + toNum(fn(x)), 0));

export const buildFacts = async (userId) => {
  const now = new Date();
  const today = istDayStart().getTime();
  const [inv, exp, pur] = await Promise.all([
    invoice.find({ userId, status: { $ne: "cancelled" }, isDemo: { $ne: true } })
      .select("invoiceNumber customer date createdAt dueDate subTotal cgst sgst igst totalAmount paidAmount payments").lean(),
    Expense.find({ userId }).select("date category totalAmount gstAmount vendor").lean(),
    Purchase.find({ userId, status: { $ne: "cancelled" } }).select("date cgst sgst igst totalAmount").lean(),
  ]);

  const thisM = monthKey(now);
  const lastM = monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const fy = fyStart(now).getTime();
  const when = (x) => new Date(x.date || x.createdAt);
  const inMonth = (x, k) => monthKey(when(x)) === k;

  const received = (k) => {
    let t = 0;
    for (const i of inv) for (const p of i.payments || []) if (monthKey(p.date) === k && p.method !== "Credit Note") t += toNum(p.amount);
    return round2(t);
  };

  // who owes what
  const owing = new Map();
  const overdue = [];
  let outstanding = 0, openCount = 0, overdueTotal = 0;
  for (const i of inv) {
    const bal = balanceOf(i);
    if (bal <= 0) continue;
    outstanding += bal; openCount += 1;
    const name = i.customer?.name || "Customer";
    const o = owing.get(name) || { customer: name, balance: 0, invoices: 0, oldestDaysLate: 0 };
    o.balance += bal; o.invoices += 1;
    if (i.dueDate) {
      const late = Math.round((today - istDayStart(new Date(i.dueDate).getTime()).getTime()) / DAY);
      if (late > 0) { overdueTotal += bal; overdue.push({ number: i.invoiceNumber, customer: name, balance: round2(bal), dueDate: new Date(i.dueDate).toISOString().slice(0, 10), daysLate: late }); o.oldestDaysLate = Math.max(o.oldestDaysLate, late); }
    }
    owing.set(name, o);
  }
  overdue.sort((a, b) => b.balance - a.balance);

  const billedByCustomer = new Map();
  for (const i of inv) if (when(i).getTime() >= fy) { const n = i.customer?.name || "Customer"; billedByCustomer.set(n, (billedByCustomer.get(n) || 0) + toNum(i.totalAmount)); }

  const monthly = [];
  for (let k = 5; k >= 0; k--) {
    const key = monthKey(new Date(now.getFullYear(), now.getMonth() - k, 1));
    monthly.push({ month: key, billed: sum(inv.filter((i) => inMonth(i, key)), (i) => i.totalAmount), received: received(key) });
  }

  const cats = new Map();
  exp.filter((e) => inMonth(e, thisM)).forEach((e) => cats.set(e.category || "Other", (cats.get(e.category || "Other") || 0) + toNum(e.totalAmount)));

  const outputGst = (k) => sum(inv.filter((i) => inMonth(i, k)), (i) => toNum(i.cgst) + toNum(i.sgst) + toNum(i.igst));
  const inputGst = (k) => round2(sum(exp.filter((e) => inMonth(e, k)), (e) => e.gstAmount) + sum(pur.filter((p) => inMonth(p, k)), (p) => toNum(p.cgst) + toNum(p.sgst) + toNum(p.igst)));

  return {
    today: new Date().toISOString().slice(0, 10),
    note: "All money is in Indian rupees. 'billed' includes GST.",
    thisMonth: { billed: sum(inv.filter((i) => inMonth(i, thisM)), (i) => i.totalAmount), invoices: inv.filter((i) => inMonth(i, thisM)).length, received: received(thisM), expenses: sum(exp.filter((e) => inMonth(e, thisM)), (e) => e.totalAmount) },
    lastMonth: { billed: sum(inv.filter((i) => inMonth(i, lastM)), (i) => i.totalAmount), invoices: inv.filter((i) => inMonth(i, lastM)).length, received: received(lastM), expenses: sum(exp.filter((e) => inMonth(e, lastM)), (e) => e.totalAmount) },
    financialYear: { billed: sum(inv.filter((i) => when(i).getTime() >= fy), (i) => i.totalAmount), expenses: sum(exp.filter((e) => when(e).getTime() >= fy), (e) => e.totalAmount) },
    outstanding: { total: round2(outstanding), invoices: openCount },
    overdue: { total: round2(overdueTotal), invoices: overdue.length },
    topOwing: [...owing.values()].map((o) => ({ ...o, balance: round2(o.balance) })).sort((a, b) => b.balance - a.balance).slice(0, 8),
    overdueInvoices: overdue.slice(0, 15),
    topCustomersThisFY: [...billedByCustomer].map(([customer, billed]) => ({ customer, billed: round2(billed) })).sort((a, b) => b.billed - a.billed).slice(0, 8),
    monthly,
    expensesByCategoryThisMonth: [...cats].map(([category, total]) => ({ category, total: round2(total) })).sort((a, b) => b.total - a.total).slice(0, 8),
    gstThisMonth: { output: outputGst(thisM), inputCredit: inputGst(thisM), estimatedPayable: round2(outputGst(thisM) - inputGst(thisM)) },
    customers: inv.length ? new Set(inv.map((i) => i.customer?.name)).size : 0,
    invoiceCount: inv.length,
  };
};

export const SUGGESTIONS = [
  "Who owes me the most?",
  "How much did I bill this month?",
  "What is overdue?",
  "What did I spend this month?",
  "Who are my best customers?",
  "How much GST do I owe this month?",
];

/** Simple answers for the common questions, used when no AI key is set. */
export const basicAnswer = (q, f) => {
  const t = String(q || "").toLowerCase();
  const list = (rows, fmt) => rows.map(fmt).join("\n");

  if (/(who|which).*(owe|pay|late)|owes? me|most.*owe|owe.*most/.test(t)) {
    if (!f.topOwing.length) return "Nobody owes you anything right now. Every invoice is paid.";
    return `You are owed ${inr(f.outstanding.total)} across ${f.outstanding.invoices} invoices. The biggest:\n${list(f.topOwing.slice(0, 5), (o, i) => `${i + 1}. ${o.customer}: ${inr(o.balance)}`)}`;
  }
  if (/overdue|late|chase|follow/.test(t)) {
    if (!f.overdueInvoices.length) return "Nothing is overdue. Nice.";
    return `${f.overdue.invoices} invoices are overdue, ${inr(f.overdue.total)} in all:\n${list(f.overdueInvoices.slice(0, 6), (o) => `• ${o.customer}, ${o.number}: ${inr(o.balance)} (${o.daysLate} days late)`)}`;
  }
  if (/gst|tax/.test(t)) return `This month you charged about ${inr(f.gstThisMonth.output)} GST and have ${inr(f.gstThisMonth.inputCredit)} input credit, so roughly ${inr(f.gstThisMonth.estimatedPayable)} to pay. Open GST filing for the exact figures.`;
  if (/expense|spent|spend|cost/.test(t)) {
    const c = f.expensesByCategoryThisMonth;
    return `You spent ${inr(f.thisMonth.expenses)} this month (${inr(f.lastMonth.expenses)} last month).${c.length ? `\n${list(c.slice(0, 4), (x) => `• ${x.category}: ${inr(x.total)}`)}` : ""}`;
  }
  if (/best|top|biggest|largest/.test(t) && /customer|client|party/.test(t)) {
    if (!f.topCustomersThisFY.length) return "No invoices yet this financial year.";
    return `Your top customers this financial year:\n${list(f.topCustomersThisFY.slice(0, 5), (c, i) => `${i + 1}. ${c.customer}: ${inr(c.billed)}`)}`;
  }
  if (/sale|sold|bill|revenue|turnover|earn|income|received|collect/.test(t)) {
    return `This month you billed ${inr(f.thisMonth.billed)} in ${f.thisMonth.invoices} invoices and received ${inr(f.thisMonth.received)}. Last month: billed ${inr(f.lastMonth.billed)}, received ${inr(f.lastMonth.received)}.`;
  }
  if (/outstanding|pending|receivable|to collect/.test(t)) return `You still have ${inr(f.outstanding.total)} to collect across ${f.outstanding.invoices} invoices, of which ${inr(f.overdue.total)} is overdue.`;
  return null;
};

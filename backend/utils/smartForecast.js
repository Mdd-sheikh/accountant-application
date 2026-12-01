// Cash-flow forecast: when will the money owed to you probably arrive?
//
// For every open invoice:
//   expected date = due date + how late this customer usually pays (never earlier than "soon")
//   chance        = from the customer's late-payer score (reliable ≈ 95 %, risky ≈ 35 %),
//                   reduced further the longer the invoice has already been overdue
//   likely money  = balance × chance            (the number to plan with)
//   scheduled     = balance                      (what you are owed on paper)
// Money already received this month is added from real payment dates.

import { balanceOf, round2 } from "./invoiceStatus.js";
import { customerKey } from "./smartRisk.js";

const DAY = 86400000;
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => new Date(new Date(d).getTime() + n * DAY);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export const buildForecast = (invoices, risk, now = new Date(), weeks = 8) => {
  const today = startOfDay(now);
  const riskBy = new Map(risk.map((r) => [r.key, r]));
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1);

  const open = [];
  let receivedThisMonth = 0;
  for (const inv of invoices) {
    if (inv.status === "cancelled") continue;
    for (const p of inv.payments || []) {
      if (p.refType || !p.date) continue;
      const d = new Date(p.date);
      if (d >= monthStart && d < monthEnd) receivedThisMonth += Number(p.amount) || 0;
    }
    const balance = balanceOf(inv);
    if (balance <= 0) continue;

    const r = riskBy.get(customerKey(inv));
    const known = r && r.level !== "new";
    const due = inv.dueDate ? new Date(inv.dueDate) : addDays(inv.date || inv.createdAt, 15);
    // same rule as the rest of the app: overdue the moment the due date has passed (a day late counts as 1)
    const overdueDays = due < now ? Math.max(1, Math.ceil((now - due) / DAY)) : 0;
    const habit = known ? clamp(r.avgDelayDays, 0, 60) : 0;

    let expected = addDays(due, habit);
    if (expected < today) expected = addDays(today, overdueDays ? clamp(Math.round(habit / 2) || 7, 3, 30) : 1);

    let chance = known ? clamp(0.35 + (r.score / 100) * 0.6, 0.35, 0.95) : 0.8;
    if (overdueDays > 60) chance *= 0.6;
    else if (overdueDays > 30) chance *= 0.8;

    open.push({
      invoiceId: String(inv._id), number: inv.invoiceNumber, customer: inv.customer?.name || "",
      balance, due, expected, overdueDays, chance: Math.round(chance * 100) / 100, likely: round2(balance * chance),
      level: known ? r.level : "new",
    });
  }

  const sum = (arr, k) => round2(arr.reduce((s, x) => s + x[k], 0));
  const within = (days) => open.filter((x) => x.expected < addDays(today, days));

  const weekly = [];
  for (let i = 0; i < weeks; i += 1) {
    const from = addDays(today, i * 7), to = addDays(today, (i + 1) * 7);
    const inWeek = open.filter((x) => x.expected >= from && x.expected < to);
    weekly.push({ from, to, likely: sum(inWeek, "likely"), scheduled: sum(inWeek, "balance"), count: inWeek.length });
  }

  const restOfMonth = open.filter((x) => x.expected < monthEnd);
  const overdue = open.filter((x) => x.overdueDays > 0);
  return {
    receivedThisMonth: round2(receivedThisMonth),
    thisMonth: { likelyMore: sum(restOfMonth, "likely"), scheduledMore: sum(restOfMonth, "balance") },
    projectedMonthTotal: round2(receivedThisMonth + sum(restOfMonth, "likely")),
    next30: { likely: sum(within(30), "likely"), scheduled: sum(within(30), "balance"), count: within(30).length },
    next60: { likely: sum(within(60), "likely"), scheduled: sum(within(60), "balance"), count: within(60).length },
    next90: { likely: sum(within(90), "likely"), scheduled: sum(within(90), "balance"), count: within(90).length },
    totalOutstanding: sum(open, "balance"),
    overdue: { amount: sum(overdue, "balance"), count: overdue.length },
    weekly,
    upcoming: [...open].sort((a, b) => a.expected - b.expected).slice(0, 10),
  };
};

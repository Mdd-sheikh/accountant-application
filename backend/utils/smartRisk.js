// Late-payer score: how reliably does each customer pay, judged from their own history?
//
//   score = 100
//         − min(40, 1.5 × average days paid after the due date)     (habit)
//         − 25 × share of paid invoices that were more than 3 days late
//         − min(35, 10 + 0.5 × days the worst open invoice is overdue)   (only if something is overdue now)
//   clamped to 0–100.   ≥ 75 reliable · 50–74 average · < 50 risky · "new" = not enough history yet.
//
// Everything is computed from stored invoices and their payment dates — nothing is guessed.

import { balanceOf, round2, toNum } from "./invoiceStatus.js";

const DAY = 86400000;

export const customerKey = (inv) => {
  const id = inv.customer?.customerId;
  if (id) return String(id);
  return `name:${String(inv.customer?.name || "").trim().toLowerCase()}`;
};

const dueOf = (inv) => (inv.dueDate ? new Date(inv.dueDate) : new Date(new Date(inv.date || inv.createdAt).getTime() + 15 * DAY));

/** When the customer actually settled the invoice (ignores credit-note adjustments). */
const settledOn = (inv) => {
  const pays = (inv.payments || []).filter((p) => !p.refType && p.date);
  if (!pays.length) return null;
  return new Date(Math.max(...pays.map((p) => new Date(p.date).getTime())));
};

export const levelOf = (score, history) => (history < 2 ? "new" : score >= 75 ? "reliable" : score >= 50 ? "average" : "risky");

/** Returns one record per customer, riskiest first. */
export const computeRisk = (invoices, now = new Date()) => {
  const groups = new Map();
  for (const inv of invoices) {
    if (inv.status === "cancelled") continue;
    const key = customerKey(inv);
    if (!groups.has(key)) groups.set(key, { key, customerId: inv.customer?.customerId ? String(inv.customer.customerId) : null, name: inv.customer?.name || "Unknown", list: [] });
    groups.get(key).list.push(inv);
  }

  const out = [];
  for (const g of groups.values()) {
    const delays = [];                       // days late for fully-paid invoices (negative = early)
    let open = 0, outstanding = 0, overdueAmount = 0, maxOverdueDays = 0, overdueCount = 0, billed = 0;

    for (const inv of g.list) {
      const total = round2(inv.totalAmount);
      billed += total;
      const due = dueOf(inv);
      if (total > 0 && round2(inv.paidAmount) >= total) {
        const paidOn = settledOn(inv);
        if (paidOn) delays.push(Math.round((paidOn - due) / DAY));
      } else {
        const bal = balanceOf(inv);
        if (bal > 0) {
          open += 1;
          outstanding += bal;
          if (due < now) {
            overdueCount += 1;
            overdueAmount += bal;
            maxOverdueDays = Math.max(maxOverdueDays, Math.max(1, Math.ceil((now - due) / DAY)));
          }
        }
      }
    }

    const history = delays.length + overdueCount;
    const avgDelay = delays.length ? delays.reduce((s, d) => s + d, 0) / delays.length : 0;
    const lateShare = delays.length ? delays.filter((d) => d > 3).length / delays.length : 0;
    const onTimeRate = delays.length ? Math.round((delays.filter((d) => d <= 3).length / delays.length) * 100) : null;

    let score = 100 - Math.min(40, Math.max(0, avgDelay) * 1.5) - 25 * lateShare;
    if (overdueCount) score -= Math.min(35, 10 + maxOverdueDays * 0.5);
    score = Math.max(0, Math.min(100, Math.round(score)));

    out.push({
      key: g.key, customerId: g.customerId, name: g.name,
      score, level: levelOf(score, history),
      avgDelayDays: Math.round(avgDelay * 10) / 10,
      onTimeRate, paidCount: delays.length, openCount: open,
      outstanding: round2(outstanding), overdueAmount: round2(overdueAmount), overdueCount, maxOverdueDays,
      totalBilled: round2(billed),
    });
  }
  return out.sort((a, b) => a.score - b.score || b.outstanding - a.outstanding);
};

/** One sentence the editor can show before you extend credit to this customer. */
export const riskMessage = (r) => {
  if (!r || r.level === "new" || r.level === "reliable") return null;
  const bits = [];
  if (r.avgDelayDays >= 3) bits.push(`usually pays about ${Math.round(r.avgDelayDays)} days after the due date`);
  if (r.overdueCount) bits.push(`has ₹${Math.round(r.overdueAmount).toLocaleString("en-IN")} overdue across ${r.overdueCount} invoice${r.overdueCount === 1 ? "" : "s"}${r.maxOverdueDays ? ` (up to ${r.maxOverdueDays} days late)` : ""}`);
  if (!bits.length) return null;
  return `${r.name} ${bits.join(" and ")}.`;
};

export { toNum };

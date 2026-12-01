// Shared helpers for invoice money maths and payment status.

export const toNum = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export const round2 = (n) => Math.round((toNum(n) + Number.EPSILON) * 100) / 100;

/**
 * Derive the status shown to the user from stored money fields.
 * Stored `status` is only authoritative for "cancelled"; everything else is
 * computed so an invoice becomes "overdue" automatically once its due date passes.
 *   cancelled | paid | overdue | partial | unpaid
 */
export const deriveStatus = (inv, now = new Date()) => {
  if (inv.status === "cancelled") return "cancelled";

  const total = round2(inv.totalAmount);
  const paid = round2(inv.paidAmount);

  if (total > 0 && paid >= total) return "paid";
  if (inv.dueDate && new Date(inv.dueDate) < now) return "overdue";
  return paid > 0 ? "partial" : "unpaid";
};

export const balanceOf = (inv) =>
  Math.max(0, round2(toNum(inv.totalAmount) - toNum(inv.paidAmount)));

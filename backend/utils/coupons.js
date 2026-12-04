// Coupon rules in one place: checking a code and working out the discount. Used by checkout and the "apply" button.

import { Coupon } from "../models/coupon.js";
import BillingOrder from "../models/billingOrder.js";

export const normalizeCode = (c) => String(c || "").trim().toUpperCase().replace(/\s+/g, "");

/**
 * Whole rupees (or dollars) off `price` for this coupon. Never takes the price below 1 (₹1 or $1).
 * A flat coupon is in rupees; for a US$ payment it needs its own dollar amount (valueUsd), else it does not apply.
 * A maximum discount is a rupee cap, so it only applies to rupee payments.
 */
export const discountFor = (coupon, price, currency = "INR") => {
  let off;
  if (coupon.type === "percent") {
    off = (price * coupon.value) / 100;
    if (coupon.maxDiscount && currency === "INR") off = Math.min(off, coupon.maxDiscount);
  } else {
    off = currency === "USD" ? (coupon.valueUsd || 0) : coupon.value;
  }
  off = Math.round(off);
  return Math.max(0, Math.min(off, price - 1));
};

/**
 * Checks a code for this user, plan and billing cycle.
 * Returns { coupon, original, discount, final } (rupees) or { error }.
 */
export const checkCoupon = async ({ code, userId, plan, cycle, price, currency = "INR" }) => {
  const c = normalizeCode(code);
  if (!c) return { error: "Enter a coupon code" };
  const coupon = await Coupon.findOne({ code: c });
  const now = new Date();

  if (!coupon || !coupon.active) return { error: "This coupon code is not valid" };
  if (coupon.validFrom && coupon.validFrom > now) return { error: "This coupon is not active yet" };
  if (coupon.validUntil && coupon.validUntil < now) return { error: "This coupon has expired" };
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) return { error: "This coupon has been fully used" };
  if (coupon.plans.length && !coupon.plans.includes(plan)) return { error: `This coupon works on ${coupon.plans.join(" and ")} only` };
  if (coupon.cycles.length && !coupon.cycles.includes(cycle)) return { error: `This coupon works on ${coupon.cycles.join(" and ")} billing only` };

  if (coupon.perUserLimit) {
    const used = await BillingOrder.countDocuments({ userId, couponCode: coupon.code, status: "paid" });
    if (used >= coupon.perUserLimit) return { error: "You have already used this coupon" };
  }

  if (currency === "USD" && coupon.type === "flat" && !coupon.valueUsd) return { error: "This coupon is for payments in Indian rupees only" };

  const discount = discountFor(coupon, price, currency);
  if (discount <= 0) return { error: "This coupon does not reduce the price of this plan" };
  return { coupon, original: price, discount, final: price - discount, currency };
};

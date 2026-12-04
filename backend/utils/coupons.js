// Coupon rules in one place: checking a code and working out the discount. Used by checkout and the "apply" button.

import { Coupon } from "../models/coupon.js";
import BillingOrder from "../models/billingOrder.js";

export const normalizeCode = (c) => String(c || "").trim().toUpperCase().replace(/\s+/g, "");

/** Rupees off `rupees` for this coupon. Never takes the price below ₹1 (the smallest amount Razorpay accepts). */
export const discountFor = (coupon, rupees) => {
  let off = coupon.type === "percent" ? (rupees * coupon.value) / 100 : coupon.value;
  if (coupon.type === "percent" && coupon.maxDiscount) off = Math.min(off, coupon.maxDiscount);
  off = Math.round(off);
  return Math.max(0, Math.min(off, rupees - 1));
};

/**
 * Checks a code for this user, plan and billing cycle.
 * Returns { coupon, original, discount, final } (rupees) or { error }.
 */
export const checkCoupon = async ({ code, userId, plan, cycle, price }) => {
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

  const discount = discountFor(coupon, price);
  if (discount <= 0) return { error: "This coupon does not reduce the price of this plan" };
  return { coupon, original: price, discount, final: price - discount };
};

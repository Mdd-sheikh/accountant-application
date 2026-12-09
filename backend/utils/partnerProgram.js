// The referral programme's database logic: settings, attaching a partner to a new customer,
// paying out a commission when that customer pays, and taking it back on a refund.
//
// Safety rules (each one is deliberate):
//   • A partner is attached ONLY when the customer account is created. It can never be added or changed later.
//   • Only an APPROVED partner (with a code) can be attached, and only while the programme is on.
//   • A commission is created only from a real, verified Razorpay payment in rupees (never a plan the admin granted).
//   • One commission per referred customer (unique in the database): first payment only, repeats are ignored.
//   • A partner never earns from their own account (same email or mobile).
//   • A commission waits `holdDays` before it can be withdrawn, so a refund can still take it back.

import { Partner, Commission } from "../models/partner.js";
import { UserRegister } from "../models/User.js";
import { getSetting, setSetting } from "./settings.js";
import {
  availableOn, cleanCode, commissionAmount, isSelfReferral, makeCode, normalizeProgram, validCode,
} from "./partnerTools.js";

const KEY = "partnerProgram";

export const getProgram = async () => {
  try { return normalizeProgram(await getSetting(KEY)); }
  catch (e) { console.error("PARTNER SETTINGS ERROR 👉", e.message); return normalizeProgram(null); }
};
export const saveProgram = (value) => setSetting(KEY, value);

/**
 * For a NEW customer account: who referred them? Returns fields to put on the new account, or {}.
 * Never throws: a bad or unknown code simply means "no partner", and signup carries on.
 */
export const attachReferral = async (ref, person) => {
  try {
    const code = cleanCode(ref);
    if (!validCode(code)) return {};
    const program = await getProgram();
    if (!program.enabled) return {};
    const partner = await Partner.findOne({ code, status: "approved" }).select("email phone").lean();
    if (!partner) return {};
    if (isSelfReferral(partner, person)) return {};
    return { referredBy: partner._id, referredAt: new Date() };
  } catch (e) {
    console.error("REFERRAL ATTACH ERROR 👉", e.message);
    return {};
  }
};

/** A fresh referral code nobody has. */
export const uniqueCode = async (name) => {
  for (let i = 0; i < 8; i += 1) {
    const code = makeCode(name);
    if (!(await Partner.exists({ code }))) return code;
  }
  throw new Error("Could not make a referral code. Please try again.");
};

/**
 * A customer's plan payment was confirmed. If a partner brought them, record the partner's commission.
 * Safe to call any number of times for the same order. Returns the commission, or null when none is due.
 */
export const awardCommission = async (order, paymentId) => {
  const program = await getProgram();
  if (!program.enabled) return null;
  if ((order.currency || "INR") !== "INR") return null;              // payouts are in rupees

  const user = await UserRegister.findById(order.userId).select("referredBy email phone").lean();
  if (!user?.referredBy) return null;

  const partner = await Partner.findById(user.referredBy).select("status email phone commissionPercent").lean();
  if (!partner || partner.status !== "approved") return null;         // pending, rejected or suspended partners earn nothing
  if (isSelfReferral(partner, user)) return null;

  const percent = partner.commissionPercent ?? program.commissionPercent;
  const amount = commissionAmount(order.amount, percent);
  if (amount < 1) return null;

  try {
    return await Commission.create({
      partnerId: partner._id,
      referredUserId: user._id,
      orderId: order.razorpayOrderId,
      paymentId,
      plan: order.plan,
      cycle: order.cycle,
      base: order.amount,
      percent,
      amount,
      availableOn: availableOn(new Date(), program.holdDays),
    });
  } catch (e) {
    if (e?.code === 11000) return null;                              // already recorded (or not their first payment)
    throw e;
  }
};

/**
 * A payment was refunded. A full refund takes back the commission, if it is still on hold or ready.
 * (A commission already asked for or paid is left for the admin to settle by hand.)
 */
export const reverseForRefund = async (paymentId, refundedPaise) => {
  if (!paymentId) return null;
  const c = await Commission.findOne({ paymentId });
  if (!c) return null;
  if (Number(refundedPaise) < c.base) return null;                   // partial refund: the admin decides
  return Commission.findOneAndUpdate(
    { _id: c._id, status: "pending" },
    { $set: { status: "reversed", reversedAt: new Date(), reversedReason: "Customer payment refunded" } },
    { new: true },
  );
};

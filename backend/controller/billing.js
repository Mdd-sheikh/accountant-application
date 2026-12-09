// Plans, checkout and payment confirmation (Razorpay).

import Subscription from "../models/subscription.js";
import BillingOrder from "../models/billingOrder.js";
import { PLANS, PLAN_ORDER, CYCLES, getPlanState, isEnforced, periodEnd, priceFor, resolveCurrency, countryOf } from "../utils/plans.js";
import { checkMail } from "../utils/mailer.js";
import { checkAI } from "../utils/ai.js";
import { whatsappConfigured } from "../utils/whatsapp.js";
import { Coupon } from "../models/coupon.js";
import { checkCoupon } from "../utils/coupons.js";
import { notifySubscriptionPaid } from "../utils/subscriptionNotify.js";
import { awardCommission, reverseForRefund } from "../utils/partnerProgram.js";
import { checkCredentials, createOrder, razorpayConfigured, razorpayKeyId, verifyPaymentSignature, verifyWebhookSignature } from "../utils/razorpay.js";

const fail = (res, code, message) => res.status(code).json({ success: false, message });

const publicPlan = (p) => ({
  key: p.key, name: p.name, price: p.price, priceUsd: p.priceUsd,
  invoiceLimit: p.invoiceLimit, invoicePeriod: p.invoicePeriod,
  teamMembers: p.teamMembers, recurring: p.recurring, ai: p.ai, voice: p.voice, advanced: p.advanced,
});

// ============ GET /api/billing/plans  (no login: the pricing page uses it too) ============
export const listPlans = (req, res) => {
  res.status(200).json({
    success: true,
    plans: PLAN_ORDER.map((k) => publicPlan(PLANS[k])),
    paymentsEnabled: razorpayConfigured(),
    enforced: isEnforced(),
    country: countryOf(req),          // null when the hosting network does not say; the app then guesses
  });
};

// ============ GET /api/billing/status ============
export const getStatus = async (req, res) => {
  try {
    const state = await getPlanState(req.user._id);
    res.status(200).json({
      success: true,
      ...state,
      paymentsEnabled: razorpayConfigured(),
      canPay: req.role === "owner",
    });
  } catch (error) { fail(res, 500, error.message); }
};

// ============ GET /api/billing/history ============
export const getHistory = async (req, res) => {
  try {
    const sub = await Subscription.findOne({ userId: req.user._id });
    const payments = [...(sub?.payments || [])].reverse().map((p) => ({
      orderId: p.orderId, paymentId: p.paymentId, plan: p.plan, cycle: p.cycle, amount: p.amount / 100, currency: p.currency || "INR", paidAt: p.paidAt,
    }));
    res.status(200).json({ success: true, payments });
  } catch (error) { fail(res, 500, error.message); }
};

// ============ POST /api/billing/order  { plan, cycle, currency?, coupon? } ============
// The price comes from PLANS above, never from the request. currency is "INR" or "USD"; a visitor the server can
// place outside India always pays in USD.
export const createCheckout = async (req, res) => {
  try {
    if (!razorpayConfigured()) return fail(res, 503, "Online payments are not switched on yet. Please try again later.");

    const { plan, cycle } = req.body;
    if (!["standard", "premium"].includes(plan)) return fail(res, 400, "Choose Standard or Premium");
    if (!CYCLES.includes(cycle)) return fail(res, 400, "Choose monthly or yearly billing");

    const currency = resolveCurrency(req, req.body.currency);
    const unit = priceFor(plan, cycle, currency);            // whole rupees or dollars
    if (!(Math.round(unit * 100) >= 100)) return fail(res, 400, "This plan has no price set");

    // an optional coupon: the discount is worked out here, never taken from the request
    let amount = Math.round(unit * 100);                     // paise or cents
    let couponCode = null;
    let discount = 0;
    if (req.body.coupon) {
      const r = await checkCoupon({ code: req.body.coupon, userId: req.user._id, plan, cycle, price: unit, currency });
      if (r.error) return fail(res, 400, r.error);
      couponCode = r.coupon.code;
      discount = r.discount * 100;
      amount -= discount;
    }

    const order = await createOrder({
      amount,
      currency,
      receipt: `bw_${String(req.user._id).slice(-8)}_${Date.now()}`.slice(0, 40),
      notes: { userId: String(req.user._id), plan, cycle, currency, ...(couponCode ? { coupon: couponCode } : {}) },
    });

    await BillingOrder.create({ userId: req.user._id, plan, cycle, amount, currency, couponCode, discount, razorpayOrderId: order.id });

    res.status(201).json({
      success: true,
      keyId: razorpayKeyId(),
      orderId: order.id,
      amount,
      currency,
      description: `Bookwise ${PLANS[plan].name} · ${cycle === "yearly" ? "1 year" : "1 month"}`,
      prefill: { name: req.actor?.name, email: req.actor?.email },
    });
  } catch (error) {
    console.error("BILLING ORDER ERROR 👉", error.providerStatus ?? "", error.reason || error.message);

    // Razorpay's own status code must never become ours: a 401 from Razorpay (bad API keys)
    // would look like "your login expired" to the app.
    if (error.providerStatus === 401) {
      return res.status(502).json({
        success: false,
        code: "PAYMENT_PROVIDER_KEYS",
        message: "Razorpay rejected this server's API keys, so payments can't start. The site owner needs to check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the server settings — they must be a matching pair from the same Razorpay account and mode (test or live).",
      });
    }
    if (error.providerStatus === 400) {
      return res.status(502).json({ success: false, code: "PAYMENT_PROVIDER", message: `Razorpay could not create the order: ${error.reason || "invalid request"}` });
    }
    res.status(502).json({ success: false, code: "PAYMENT_PROVIDER", message: "We couldn't reach the payment provider. Please try again in a moment." });
  }
};

// ============ POST /api/billing/coupon  { code, plan, cycle } ============
// Lets the "Apply" button show the new price before the person pays.
export const checkCouponCode = async (req, res) => {
  try {
    const { code, plan, cycle } = req.body;
    if (!["standard", "premium"].includes(plan) || !CYCLES.includes(cycle)) return fail(res, 400, "Choose a plan and billing period first");
    const currency = resolveCurrency(req, req.body.currency);
    const r = await checkCoupon({ code, userId: req.user._id, plan, cycle, price: priceFor(plan, cycle, currency), currency });
    if (r.error) return fail(res, 400, r.error);
    res.status(200).json({
      success: true, code: r.coupon.code, description: r.coupon.description,
      original: r.original, discount: r.discount, final: r.final, currency,
    });
  } catch (error) { console.error("COUPON CHECK ERROR 👉", error.message); fail(res, 500, "Could not check the coupon"); }
};

// Marks an order paid and extends the subscription. Safe to call twice (browser + webhook).
export const activateOrder = async (order, paymentId) => {
  if (order.status === "paid") return false;

  // claim the order atomically so a webhook and the browser cannot both extend the plan
  const claimed = await BillingOrder.findOneAndUpdate(
    { _id: order._id, status: "created" },
    { $set: { status: "paid", paymentId, paidAt: new Date() } },
    { new: true }
  );
  if (!claimed) return false;

  const now = new Date();
  let sub = await Subscription.findOne({ userId: order.userId });
  if (!sub) sub = new Subscription({ userId: order.userId });

  // renewing the same plan before it ends adds time on top; anything else starts now
  const stillActive = sub.plan === order.plan && sub.currentPeriodEnd && sub.currentPeriodEnd > now;
  const start = stillActive ? sub.currentPeriodEnd : now;
  if (!stillActive) sub.currentPeriodStart = now;

  sub.plan = order.plan;
  sub.cycle = order.cycle;
  sub.currentPeriodEnd = periodEnd(start, order.cycle);
  if (claimed.couponCode) Coupon.updateOne({ code: claimed.couponCode }, { $inc: { usedCount: 1 } }).catch((e) => console.error("COUPON COUNT ERROR 👉", e.message));
  sub.payments.push({ orderId: order.razorpayOrderId, paymentId, plan: order.plan, cycle: order.cycle, amount: order.amount, currency: order.currency || "INR" });
  await sub.save();

  // a referral partner's commission (only a real Razorpay payment reaches here). Never allowed to undo the payment.
  try { await awardCommission(claimed, paymentId); } catch (e) { console.error("PARTNER COMMISSION ERROR 👉", e.message); }

  // receipt by email / WhatsApp — best effort, and never allowed to hold up or undo the payment
  let notice = { email: "failed", whatsapp: "failed" };
  try {
    notice = await Promise.race([
      notifySubscriptionPaid({ order: claimed, paymentId, sub }),
      new Promise((resolve) => setTimeout(() => resolve({ email: "pending", whatsapp: "pending" }), 9000)),
    ]);
  } catch (e) { console.error("SUBSCRIPTION NOTIFY ERROR 👉", e.message); }
  return { notice };
};

// ============ POST /api/billing/verify  (called by the browser after paying) ============
export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;
    if (!orderId || !paymentId || !signature) return fail(res, 400, "Payment details are missing");

    if (!verifyPaymentSignature(orderId, paymentId, signature)) {
      return fail(res, 400, "The payment could not be verified. If money was taken, contact support with your payment ID.");
    }

    const order = await BillingOrder.findOne({ razorpayOrderId: orderId, userId: req.user._id });
    if (!order) return fail(res, 404, "Order not found");

    const done = await activateOrder(order, paymentId);
    const state = await getPlanState(req.user._id);
    res.status(200).json({ success: true, message: `You are now on the ${PLANS[order.plan].name} plan.`, notice: done?.notice, ...state });
  } catch (error) {
    console.error("BILLING VERIFY ERROR 👉", error.message);
    fail(res, 500, "Something went wrong while confirming the payment.");
  }
};

// ============ POST /api/billing/webhook  (called by Razorpay — backup if the browser closes) ============
export const webhook = async (req, res) => {
  try {
    if (!verifyWebhookSignature(req.rawBody, req.headers["x-razorpay-signature"])) {
      return res.status(400).json({ success: false });
    }
    const event = req.body?.event;
    if (event === "payment.captured" || event === "order.paid") {
      const payment = req.body?.payload?.payment?.entity;
      const orderId = payment?.order_id || req.body?.payload?.order?.entity?.id;
      if (orderId) {
        const order = await BillingOrder.findOne({ razorpayOrderId: orderId });
        // never trust an amount the order does not match
        if (order && (!payment?.amount || payment.amount === order.amount)) await activateOrder(order, payment?.id);
      }
    }
    if (event === "refund.processed") {
      // a fully refunded payment takes back its partner commission (if it has not been paid out yet)
      const refund = req.body?.payload?.refund?.entity;
      if (refund?.payment_id) await reverseForRefund(refund.payment_id, refund.amount).catch((e) => console.error("PARTNER REFUND ERROR 👉", e.message));
    }
    res.status(200).json({ success: true });      // always 200 once the signature is valid
  } catch (error) {
    console.error("BILLING WEBHOOK ERROR 👉", error.message);
    res.status(500).json({ success: false });
  }
};

// ============ GET /api/billing/check  (owner only) ============
// Tells the owner, in plain words, whether Razorpay accepts the server's keys.
export const checkPayments = async (req, res) => {
  try {
    const result = await checkCredentials();
    const [mail, ai] = await Promise.all([checkMail(), checkAI()]);
    res.status(200).json({ success: true, ...result, mail, ai, whatsappConfigured: whatsappConfigured() });
  } catch (error) {
    res.status(200).json({ success: true, ok: false, reason: error.message });
  }
};

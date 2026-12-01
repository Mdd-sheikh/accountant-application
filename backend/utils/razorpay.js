// Thin Razorpay client (REST) — orders and signature checks. No SDK needed.
//
// Environment variables:
//   RAZORPAY_KEY_ID          public key (starts with rzp_test_ or rzp_live_)
//   RAZORPAY_KEY_SECRET      secret key — never sent to the browser
//   RAZORPAY_WEBHOOK_SECRET  optional: secret set on the webhook in the Razorpay dashboard

import crypto from "crypto";
import axios from "axios";

export const razorpayConfigured = () => !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
export const razorpayKeyId = () => process.env.RAZORPAY_KEY_ID || "";

/** amount in paise. Throws a readable Error if Razorpay refuses. */
export const createOrder = async ({ amount, receipt, notes }) => {
  try {
    const { data } = await axios.post(
      "https://api.razorpay.com/v1/orders",
      { amount, currency: "INR", receipt, notes },
      { auth: { username: process.env.RAZORPAY_KEY_ID, password: process.env.RAZORPAY_KEY_SECRET }, timeout: 15000 }
    );
    return data;
  } catch (err) {
    const reason = err.response?.data?.error?.description || err.message;
    const e = new Error(`Razorpay: ${reason}`);
    e.status = err.response?.status || 502;
    throw e;
  }
};

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a || ""), "utf8");
  const y = Buffer.from(String(b || ""), "utf8");
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/** Checks the signature Razorpay Checkout returns after a successful payment. */
export const verifyPaymentSignature = (orderId, paymentId, signature) => {
  if (!process.env.RAZORPAY_KEY_SECRET) return false;
  const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqual(expected, signature);
};

/** Checks the X-Razorpay-Signature header of a webhook call against the raw request body. */
export const verifyWebhookSignature = (rawBody, signature) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !rawBody) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
};

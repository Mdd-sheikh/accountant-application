// Thin Razorpay client (REST) — orders and signature checks. No SDK needed.
//
// Environment variables:
//   RAZORPAY_KEY_ID          public key (starts with rzp_test_ or rzp_live_)
//   RAZORPAY_KEY_SECRET      secret key — never sent to the browser
//   RAZORPAY_WEBHOOK_SECRET  optional: secret set on the webhook in the Razorpay dashboard

import crypto from "crypto";
import axios from "axios";

// Hosting dashboards often keep stray spaces or quote marks around pasted values.
const clean = (v) => String(v || "").trim().replace(/^["']+|["']+$/g, "").trim();

const keyId = () => clean(process.env.RAZORPAY_KEY_ID);
const keySecret = () => clean(process.env.RAZORPAY_KEY_SECRET);
const hookSecret = () => clean(process.env.RAZORPAY_WEBHOOK_SECRET);

export const razorpayConfigured = () => !!(keyId() && keySecret());
export const razorpayKeyId = () => keyId();
export const razorpayMode = () => (keyId().startsWith("rzp_live_") ? "live" : keyId().startsWith("rzp_test_") ? "test" : "unknown");

const basic = () => ({ username: keyId(), password: keySecret() });

/**
 * amount in the smallest unit (paise for INR, cents for USD). On failure the Error carries providerStatus / reason for the logs;
 * the HTTP status of Razorpay is never passed on to the browser as our own status.
 */
export const createOrder = async ({ amount, currency = "INR", receipt, notes }) => {
  try {
    const { data } = await axios.post(
      "https://api.razorpay.com/v1/orders",
      { amount, currency, receipt, notes },
      { auth: basic(), timeout: 15000 }
    );
    return data;
  } catch (err) {
    const reason = err.response?.data?.error?.description || err.message;
    const e = new Error(`Razorpay: ${reason}`);
    e.providerStatus = err.response?.status || 0;      // 0 = could not reach Razorpay at all
    e.reason = reason;
    throw e;
  }
};

/** Looks up one payment — used to read the mobile number the customer entered at checkout. */
export const fetchPayment = async (paymentId) => {
  if (!paymentId || !razorpayConfigured()) return null;
  const { data } = await axios.get(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, { auth: basic(), timeout: 10000 });
  return data;
};

/** Read-only call that proves the key id and secret work together. */
export const checkCredentials = async () => {
  if (!razorpayConfigured()) return { ok: false, configured: false, reason: "RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are not set on the server." };
  try {
    await axios.get("https://api.razorpay.com/v1/orders", { params: { count: 1 }, auth: basic(), timeout: 15000 });
    return { ok: true, configured: true, mode: razorpayMode(), webhookSecretSet: !!hookSecret() };
  } catch (err) {
    return {
      ok: false, configured: true, mode: razorpayMode(), status: err.response?.status || 0,
      reason: err.response?.data?.error?.description || err.message,
    };
  }
};

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a || ""), "utf8");
  const y = Buffer.from(String(b || ""), "utf8");
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/** Checks the signature Razorpay Checkout returns after a successful payment. */
export const verifyPaymentSignature = (orderId, paymentId, signature) => {
  if (!keySecret()) return false;
  const expected = crypto.createHmac("sha256", keySecret()).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqual(expected, signature);
};

/** Checks the X-Razorpay-Signature header of a webhook call against the raw request body. */
export const verifyWebhookSignature = (rawBody, signature) => {
  const secret = hookSecret();
  if (!secret || !rawBody) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
};

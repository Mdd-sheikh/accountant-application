// One-time passcodes for signing in or registering with a mobile number.
//
// The code is generated here and only a hash is stored. How it reaches the phone depends on what you set
// on the server (checked in this order, or force one with OTP_PROVIDER=msg91|whatsapp|dev):
//
//   MSG91 SMS            MSG91_AUTH_KEY  +  MSG91_TEMPLATE_ID      (an approved DLT OTP template, e.g. "Your Bookwise code is ##OTP##")
//   WhatsApp Cloud API   WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID + WHATSAPP_OTP_TEMPLATE
//                        (an approved AUTHENTICATION template with the "copy code" button; language WHATSAPP_TEMPLATE_LANG)
//   Local testing        OTP_DEV_MODE=on   prints the code in the server console and returns it to the app.
//                        Ignored when NODE_ENV=production, so it can never leak codes on a live server.

import crypto from "crypto";
import axios from "axios";

const clean = (v) => String(v || "").trim().replace(/^["']+|["']+$/g, "").trim();

export const OTP_LENGTH = 6;
export const OTP_TTL_MS = 10 * 60 * 1000;      // a code works for 10 minutes
export const RESEND_MS = 30 * 1000;            // wait 30 s before asking for another
export const MAX_SENDS_PER_HOUR = 5;
export const MAX_TRIES = 5;

export const devMode = () => clean(process.env.OTP_DEV_MODE).toLowerCase() === "on" && process.env.NODE_ENV !== "production";

const msg91Ready = () => !!(clean(process.env.MSG91_AUTH_KEY) && clean(process.env.MSG91_TEMPLATE_ID));
const waReady = () => !!(clean(process.env.WHATSAPP_TOKEN) && clean(process.env.WHATSAPP_PHONE_NUMBER_ID) && clean(process.env.WHATSAPP_OTP_TEMPLATE));

/** "msg91" | "whatsapp" | "dev" | null (nothing can deliver a code) */
export const otpProvider = () => {
  const want = clean(process.env.OTP_PROVIDER).toLowerCase();
  if (want === "msg91") return msg91Ready() ? "msg91" : null;
  if (want === "whatsapp") return waReady() ? "whatsapp" : null;
  if (want === "dev") return devMode() ? "dev" : null;
  if (msg91Ready()) return "msg91";
  if (waReady()) return "whatsapp";
  return devMode() ? "dev" : null;
};

// ── MSG91 OTP widget ──
// The browser loads MSG91's widget, which sends and checks the code itself and hands back an access token.
// The widget id and token-auth are public (they go to the browser). MSG91_AUTH_KEY stays on the server and is
// used to confirm that token really came from MSG91.
export const widgetConfig = () => {
  const widgetId = clean(process.env.MSG91_WIDGET_ID);
  const tokenAuth = clean(process.env.MSG91_WIDGET_TOKEN);
  return widgetId && tokenAuth && clean(process.env.MSG91_AUTH_KEY) ? { widgetId, tokenAuth } : null;
};

/** Confirms a widget access token with MSG91. Returns { ok, reason } and never throws. */
export const verifyWidgetToken = async (token) => {
  try {
    const { data } = await axios.post(
      "https://control.msg91.com/api/v5/widget/verifyAccessToken",
      { authkey: clean(process.env.MSG91_AUTH_KEY), "access-token": String(token || "") },
      { headers: { "content-type": "application/json" }, timeout: 12000 }
    );
    if (data?.type === "success") return { ok: true };
    return { ok: false, reason: data?.message || "MSG91 did not accept the token" };
  } catch (err) {
    const reason = err.response?.data?.message || err.message;
    console.error("MSG91 WIDGET VERIFY ERROR 👉", err.response?.status || "", reason);
    return { ok: false, reason };
  }
};

export const generateCode = () => String(crypto.randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");

const secret = () => clean(process.env.JWT_SECRET) || "bookwise-otp";
export const hashCode = (phone, code) => crypto.createHmac("sha256", secret()).update(`${phone}:${code}`).digest("hex");

export const codeMatches = (phone, code, storedHash) => {
  if (!storedHash || !/^\d+$/.test(String(code))) return false;
  const a = Buffer.from(hashCode(phone, String(code)), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

/** Delivers the code. Returns { ok, via, reason } and never throws. */
export const deliverCode = async ({ phone, code }) => {
  const via = otpProvider();
  if (!via) return { ok: false, via: null, reason: "not_configured" };

  if (via === "dev") {
    console.log(`\n🔐 OTP (dev mode) for +${phone}: ${code}\n`);
    return { ok: true, via };
  }

  try {
    if (via === "msg91") {
      const { data } = await axios.post(
        "https://control.msg91.com/api/v5/otp",
        {},
        {
          params: { template_id: clean(process.env.MSG91_TEMPLATE_ID), mobile: phone, otp: code, otp_expiry: Math.round(OTP_TTL_MS / 60000) },
          headers: { authkey: clean(process.env.MSG91_AUTH_KEY), "content-type": "application/json" },
          timeout: 12000,
        }
      );
      if (data?.type && data.type !== "success") return { ok: false, via, reason: data.message || "MSG91 refused the request" };
      return { ok: true, via };
    }

    // WhatsApp authentication template: the code goes in the body and in the "copy code" button
    await axios.post(
      `https://graph.facebook.com/v20.0/${clean(process.env.WHATSAPP_PHONE_NUMBER_ID)}/messages`,
      {
        messaging_product: "whatsapp",
        to: phone,
        type: "template",
        template: {
          name: clean(process.env.WHATSAPP_OTP_TEMPLATE),
          language: { code: clean(process.env.WHATSAPP_TEMPLATE_LANG) || "en" },
          components: [
            { type: "body", parameters: [{ type: "text", text: code }] },
            { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
          ],
        },
      },
      { headers: { Authorization: `Bearer ${clean(process.env.WHATSAPP_TOKEN)}` }, timeout: 12000 }
    );
    return { ok: true, via };
  } catch (err) {
    const reason = err.response?.data?.error?.message || err.response?.data?.message || err.message;
    console.error("OTP SEND ERROR 👉", via, err.response?.status || "", reason);
    return { ok: false, via, reason };
  }
};

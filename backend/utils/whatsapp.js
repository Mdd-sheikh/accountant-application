// WhatsApp messages through the Meta WhatsApp Business Cloud API.
//
// WhatsApp only lets a business start a conversation with an APPROVED TEMPLATE, so this
// sends a template message. Set these on the server to switch it on:
//   WHATSAPP_TOKEN            permanent access token (System User) from Meta Business
//   WHATSAPP_PHONE_NUMBER_ID  the sending number's ID (WhatsApp → API setup)
//   WHATSAPP_TEMPLATE         name of your approved template, e.g. payment_confirmation
//   WHATSAPP_TEMPLATE_LANG    language code of the template (default "en")
//
// The template body must have exactly four variables, in this order:
//   {{1}} customer name   {{2}} plan name   {{3}} amount paid   {{4}} valid-until date
// Suggested text (category: Utility):
//   "Hi {{1}}, we received your Bookwisely {{2}} plan payment of {{3}}. Your plan is active until {{4}}. Thank you!"

import axios from "axios";

const clean = (v) => String(v || "").trim().replace(/^["']+|["']+$/g, "").trim();

export const whatsappConfigured = () =>
  !!(clean(process.env.WHATSAPP_TOKEN) && clean(process.env.WHATSAPP_PHONE_NUMBER_ID) && clean(process.env.WHATSAPP_TEMPLATE));

// Expiry reminder template (optional): WHATSAPP_EXPIRY_TEMPLATE with three variables:
//   {{1}} customer name   {{2}} plan name   {{3}} expiry date
//   "Hi {{1}}, your Bookwisely {{2}} plan ends on {{3}}. Renew in Plan & billing to keep your limits. Thank you!"
export const whatsappExpiryConfigured = () =>
  !!(clean(process.env.WHATSAPP_TOKEN) && clean(process.env.WHATSAPP_PHONE_NUMBER_ID) && clean(process.env.WHATSAPP_EXPIRY_TEMPLATE));

/** "98765 43210", "+91 98765-43210", "09876543210" -> "919876543210" (or "" if it is not a valid Indian mobile) */
export const toWhatsAppNumber = (raw) => {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? `91${d}` : "";
};

export const maskPhone = (n) => (n ? `+${n.slice(0, 2)} ••••• ${n.slice(-4)}` : "");

/** Sends the template. Returns { ok, reason } — never throws. */
export const sendTemplate = async ({ to, params, template }) => {
  const name = clean(template || process.env.WHATSAPP_TEMPLATE);
  if (!(clean(process.env.WHATSAPP_TOKEN) && clean(process.env.WHATSAPP_PHONE_NUMBER_ID) && name)) return { ok: false, reason: "not_configured" };
  try {
    await axios.post(
      `https://graph.facebook.com/v20.0/${clean(process.env.WHATSAPP_PHONE_NUMBER_ID)}/messages`,
      {
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name,
          language: { code: clean(process.env.WHATSAPP_TEMPLATE_LANG) || "en" },
          components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text: String(text).slice(0, 120) })) }],
        },
      },
      { headers: { Authorization: `Bearer ${clean(process.env.WHATSAPP_TOKEN)}` }, timeout: 12000 }
    );
    return { ok: true };
  } catch (err) {
    const reason = err.response?.data?.error?.message || err.message;
    console.error("WHATSAPP SEND ERROR 👉", err.response?.status || "", reason);
    return { ok: false, reason };
  }
};

// After a plan payment succeeds: email the receipt and (when configured) send a WhatsApp message.
// Everything here is best-effort — a failed message must never undo a payment.

import { UserRegister } from "../models/User.js";
import { mailConfigured, sendMail } from "./mailer.js";
import { sendTemplate, toWhatsAppNumber, whatsappConfigured, whatsappExpiryConfigured, maskPhone } from "./whatsapp.js";
import Subscription from "../models/subscription.js";
import { fetchPayment } from "./razorpay.js";
import { siteOrigin } from "./origin.js";
import { PLANS } from "./plans.js";

const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inr = (n, currency = "INR") => currency === "USD"
  ? `US$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  : `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
const maskEmail = (e) => String(e).replace(/^(.).*(@.*)$/, "$1•••$2");

/** Facts shared by the email, the WhatsApp message and the on-screen receipt. */
export const buildReceipt = (order, paymentId, sub) => ({
  paymentId,
  orderId: order.razorpayOrderId,
  plan: order.plan,
  planName: PLANS[order.plan]?.name || order.plan,
  cycle: order.cycle,
  amount: order.amount / 100,
  currency: order.currency || "INR",
  paidAt: sub?.payments?.[sub.payments.length - 1]?.paidAt || new Date(),
  startedOn: sub?.currentPeriodStart,
  expiresOn: sub?.currentPeriodEnd,
});

const emailHtml = (user, r, link) => `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;color:#111936;line-height:1.6">
    <div style="background:linear-gradient(120deg,#1b3fa0,#2a6ef5);color:#fff;border-radius:16px 16px 0 0;padding:24px 28px">
      <div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;opacity:.85">Payment received</div>
      <div style="font-size:24px;font-weight:700;margin-top:4px">Thank you, ${esc(user.name)}!</div>
    </div>
    <div style="border:1px solid #e6eaf3;border-top:0;border-radius:0 0 16px 16px;padding:24px 28px">
      <p>Your <b>Bookwise ${esc(r.planName)}</b> plan is now active.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14.5px">
        <tr><td style="padding:9px 0;color:#8b94ad">Plan</td><td style="text-align:right"><b>${esc(r.planName)} · ${r.cycle === "yearly" ? "1 year" : "1 month"}</b></td></tr>
        <tr><td style="padding:9px 0;color:#8b94ad;border-top:1px solid #eef1f8">Amount paid</td><td style="text-align:right;border-top:1px solid #eef1f8"><b>${inr(r.amount, r.currency)}</b></td></tr>
        <tr><td style="padding:9px 0;color:#8b94ad;border-top:1px solid #eef1f8">Payment date</td><td style="text-align:right;border-top:1px solid #eef1f8">${day(r.paidAt)}</td></tr>
        <tr><td style="padding:9px 0;color:#8b94ad;border-top:1px solid #eef1f8">Plan started</td><td style="text-align:right;border-top:1px solid #eef1f8">${r.startedOn ? day(r.startedOn) : "—"}</td></tr>
        <tr><td style="padding:9px 0;color:#8b94ad;border-top:1px solid #eef1f8">Valid until</td><td style="text-align:right;border-top:1px solid #eef1f8"><b style="color:#0fa876">${r.expiresOn ? day(r.expiresOn) : "—"}</b></td></tr>
        <tr><td style="padding:9px 0;color:#8b94ad;border-top:1px solid #eef1f8">Payment ID</td><td style="text-align:right;border-top:1px solid #eef1f8;font-family:monospace;font-size:13px">${esc(r.paymentId)}</td></tr>
      </table>
      ${link ? `<p style="text-align:center;margin:22px 0 6px"><a href="${esc(link)}" style="background:#2a6ef5;color:#fff;padding:12px 26px;border-radius:10px;text-decoration:none;display:inline-block;font-weight:700">View my subscription</a></p>` : ""}
      <p style="color:#8b94ad;font-size:13px;margin-top:22px">Keep this email as your payment receipt. We'll remind you before your plan ends — renewing early adds time after the current end date, so you never lose any.</p>
    </div>
    <p style="text-align:center;color:#8b94ad;font-size:12px;margin-top:14px">Sent by Bookwise</p>
  </div>`;

/**
 * Returns what happened, for the receipt screen:
 *   { email: "sent"|"not_configured"|"failed", emailTo, whatsapp: "sent"|"not_configured"|"no_number"|"failed", whatsappTo }
 */
export const notifySubscriptionPaid = async ({ order, paymentId, sub }) => {
  const result = { email: "not_configured", whatsapp: "not_configured" };
  const receipt = buildReceipt(order, paymentId, sub);

  let user;
  try { user = await UserRegister.findById(order.userId).select("name email"); } catch { /* ignore */ }
  if (!user) return { ...result, email: "failed", whatsapp: "failed" };

  // Razorpay already knows the phone number the customer typed at checkout
  let contact = "";
  try { contact = (await fetchPayment(paymentId))?.contact || ""; } catch { /* optional */ }

  // remember the number for later notices (e.g. expiry reminders)
  const saved = toWhatsAppNumber(contact);
  if (saved) Subscription.updateOne({ userId: order.userId }, { $set: { contact: saved } }).catch(() => {});

  // ---- email ----
  if (mailConfigured() && user.email) {
    try {
      const origin = siteOrigin("");
      await sendMail({
        to: user.email,
        subject: `Payment received — Bookwise ${receipt.planName} plan`,
        text: [
          `Hello ${user.name},`, "",
          `We received your payment of ${inr(receipt.amount, receipt.currency)} for the Bookwise ${receipt.planName} plan (${receipt.cycle}).`,
          `Plan started: ${receipt.startedOn ? day(receipt.startedOn) : "-"}`,
          `Valid until: ${receipt.expiresOn ? day(receipt.expiresOn) : "-"}`,
          `Payment ID: ${paymentId}`, "", "Thank you!",
        ].join("\n"),
        html: emailHtml(user, receipt, origin ? `${origin}/503/billing` : ""),
        fromName: "Bookwise",
      });
      result.email = "sent";
      result.emailTo = maskEmail(user.email);
    } catch (err) {
      console.error("SUBSCRIPTION EMAIL ERROR 👉", err.message);
      result.email = "failed";
    }
  }

  // ---- WhatsApp ----
  const to = toWhatsAppNumber(contact);
  if (whatsappConfigured()) {
    if (!to) result.whatsapp = "no_number";
    else {
      const r = await sendTemplate({
        to,
        params: [user.name, receipt.planName, inr(receipt.amount, receipt.currency), receipt.expiresOn ? day(receipt.expiresOn) : "-"],
      });
      result.whatsapp = r.ok ? "sent" : "failed";
      if (r.ok) result.whatsappTo = maskPhone(to);
    }
  }
  return result;
};

// ---------- expiry reminders ----------
const expiryCopy = (plan, date, stage) =>
  stage.name === "expired"
    ? { subject: `Your Bookwise ${plan} plan has expired`, head: "Your plan has expired", body: `Your ${plan} plan ended on ${date}, so the Free limits apply again. Renew any time to get your limits back.` }
    : {
        subject: stage.name === "tomorrow" ? `Your Bookwise ${plan} plan ends tomorrow` : `Your Bookwise ${plan} plan ends in ${stage.daysLeft} days`,
        head: stage.name === "tomorrow" ? "Your plan ends tomorrow" : `Your plan ends in ${stage.daysLeft} days`,
        body: `Your ${plan} plan is valid until ${date}. Renew before then and the extra time is added after your current end date, so you lose nothing.`,
      };

/** Same result shape as notifySubscriptionPaid. */
export const notifySubscriptionExpiry = async ({ user, sub, stage }) => {
  const result = { email: "not_configured", whatsapp: "not_configured" };
  const plan = PLANS[sub.plan]?.name || sub.plan;
  const date = day(sub.currentPeriodEnd);
  const c = expiryCopy(plan, date, stage);

  if (mailConfigured() && user.email) {
    try {
      const origin = siteOrigin("");
      const link = origin ? `${origin}/503/billing` : "";
      await sendMail({
        to: user.email,
        subject: c.subject,
        text: [`Hello ${user.name},`, "", c.body, ...(link ? ["", `Renew here: ${link}`] : []), "", "Thank you!"].join("\n"),
        html: `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;color:#111936;line-height:1.6">
          <div style="background:${stage.name === "expired" ? "#c0392b" : "#d98013"};color:#fff;border-radius:16px 16px 0 0;padding:22px 28px"><div style="font-size:22px;font-weight:700">${esc(c.head)}</div></div>
          <div style="border:1px solid #e6eaf3;border-top:0;border-radius:0 0 16px 16px;padding:22px 28px">
            <p>Hello ${esc(user.name)},</p><p>${esc(c.body)}</p>
            ${link ? `<p style="text-align:center;margin:22px 0 6px"><a href="${esc(link)}" style="background:#2a6ef5;color:#fff;padding:12px 26px;border-radius:10px;text-decoration:none;display:inline-block;font-weight:700">Renew my plan</a></p>` : ""}
          </div></div>`,
        fromName: "Bookwise",
      });
      result.email = "sent";
    } catch (err) {
      console.error("EXPIRY EMAIL ERROR 👉", err.message);
      result.email = "failed";
    }
  }

  if (whatsappExpiryConfigured() && sub.contact) {
    const r = await sendTemplate({ to: sub.contact, template: process.env.WHATSAPP_EXPIRY_TEMPLATE, params: [user.name, plan, date] });
    result.whatsapp = r.ok ? "sent" : "failed";
  }
  return result;
};

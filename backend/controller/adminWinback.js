// Super-admin controls for the "we miss you" emails, plus the public one-click unsubscribe.
import { UserRegister } from "../models/User.js";
import { AdminLog } from "../models/AdminLog.js";
import { mailConfigured } from "../utils/mailer.js";
import { apiBaseFor, readUnsubscribeToken, runWinback, saveWinback, sendWinbackTest, winbackStats } from "../utils/winback.js";

const audit = (req, action, detail) =>
  AdminLog.create({ adminEmail: req.admin?.email, action, detail, ip: req.headers["x-forwarded-for"]?.split(",")[0] || req.ip }).catch(() => {});
const fail = (res, code, message) => res.status(code).json({ success: false, message });
const origin = (req) => req.headers.origin || "";

export const getWinbackInfo = async (req, res) => {
  try { res.status(200).json({ success: true, ...(await winbackStats()) }); }
  catch (err) { fail(res, 500, err.message); }
};

export const saveWinbackSettings = async (req, res) => {
  try {
    const s = await saveWinback(req.body);
    await audit(req, "Changed win-back emails", `${s.enabled ? "ON" : "OFF"} · after ${s.inactiveDays} days quiet · every ${s.cooldownDays} days · max ${s.maxEmails}`);
    res.status(200).json({ success: true, ...(await winbackStats()) });
  } catch (err) { fail(res, 500, err.message); }
};

// POST /admin/winback/test  { variant: "new" | "active" }   sends a sample only to the signed-in admin's own email
export const testWinback = async (req, res) => {
  if (!mailConfigured()) return fail(res, 501, "Email is not set up on the server yet (SMTP settings).");
  try {
    await sendWinbackTest({ to: req.admin.email, variant: req.body.variant === "active" ? "active" : "new", apiBase: apiBaseFor(req), siteHint: origin(req) });
    await audit(req, "Sent win-back test email", req.admin.email);
    res.status(200).json({ success: true, message: `Sample sent to ${req.admin.email}` });
  } catch (err) { fail(res, 502, `Could not send: ${err.message}`); }
};

// POST /admin/winback/send   emails the people who are due right now, up to 100 at a time
export const sendWinbackNow = async (req, res) => {
  try {
    const r = await runWinback({ max: Math.min(100, Math.max(1, Number(req.body.limit) || 50)), force: true, apiBase: apiBaseFor(req), siteHint: origin(req) });
    if (r.reason) return fail(res, 501, r.reason);
    await audit(req, "Sent win-back emails now", `${r.sent} sent, ${r.failed} failed`);
    res.status(200).json({ success: true, ...r, ...(await winbackStats()) });
  } catch (err) { fail(res, 500, err.message); }
};

// GET /public/unsubscribe/:token   (linked from every email)
export const unsubscribe = async (req, res) => {
  const id = readUnsubscribeToken(req.params.token);
  const page = (title, body) => res.status(200).type("html").send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>
<body style="font-family:Arial,sans-serif;background:#f6f7fb;margin:0;min-height:100vh;display:grid;place-items:center;color:#121212"><div style="background:#fff;border-radius:16px;padding:32px;max-width:420px;margin:16px;text-align:center;box-shadow:0 2px 10px rgba(72,94,176,.12)"><h1 style="font-size:22px;margin:0 0 10px">${title}</h1><p style="color:#444;line-height:1.6">${body}</p></div></body></html>`);
  if (!id) return page("Link not valid", "This unsubscribe link looks incomplete. Please use the link in the latest email.");
  try { await UserRegister.updateOne({ _id: id }, { $set: { marketingOptOut: true } }); } catch { /* an unknown id still shows the same page */ }
  page("You are unsubscribed", "You will not get these reminder emails from Bookwisely any more. You can still use your account as normal.");
};

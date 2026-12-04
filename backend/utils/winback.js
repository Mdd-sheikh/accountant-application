// "We miss you" emails: a friendly reminder to people who signed up but have not used Bookwisely for a while.
//
// Rules (all editable by the super admin, and the whole feature is OFF until the admin turns it on):
//   - only account owners with an email address (not team members), never suspended accounts
//   - only people who have not been seen for `inactiveDays` days
//   - at most one email every `cooldownDays` days, and at most `maxEmails` in total per person
//   - everybody can unsubscribe with one click, and is never emailed again after that
//   - sent in daytime India hours, in small batches, so it never floods the mail server

import crypto from "crypto";
import invoice from "../models/invoice.js";
import { UserRegister } from "../models/User.js";
import { balanceOf } from "./invoiceStatus.js";
import { mailConfigured, sendMail } from "./mailer.js";
import { getSetting, setSetting } from "./settings.js";
import { siteOrigin } from "./origin.js";
import { istHour } from "./digest.js";

const DAY = 86400000;
const KEY = "winback";
export const DEFAULTS = { enabled: false, inactiveDays: 7, cooldownDays: 14, maxEmails: 3 };

const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const clamp = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

export const cleanSettings = (b = {}) => ({
  enabled: b.enabled === true,
  inactiveDays: clamp(b.inactiveDays, 3, 90, DEFAULTS.inactiveDays),
  cooldownDays: clamp(b.cooldownDays, 7, 90, DEFAULTS.cooldownDays),
  maxEmails: clamp(b.maxEmails, 1, 6, DEFAULTS.maxEmails),
});

/** The saved settings. `trackingSince` is when "last seen" started being recorded, so nobody is called inactive just
 *  because the app had not been watching them yet. It is set the first time this is read. */
export const getWinback = async () => {
  const saved = (await getSetting(KEY)) || {};
  let trackingSince = saved.trackingSince ? new Date(saved.trackingSince) : null;
  if (!trackingSince) { trackingSince = new Date(); await setSetting(KEY, { ...cleanSettings(saved), trackingSince }); }
  return { ...cleanSettings(saved), trackingSince };
};
export const saveWinback = async (body) => {
  const current = await getWinback();
  const next = { ...cleanSettings(body), trackingSince: current.trackingSince };
  await setSetting(KEY, next);
  return next;
};

// ── unsubscribe links ────────────────────────────────────────────────────────────────────────────
const sign = (id) => crypto.createHmac("sha256", `${process.env.JWT_SECRET || "bookwise"}:unsubscribe`).update(String(id)).digest("hex").slice(0, 32);
export const unsubscribeToken = (id) => `${id}.${sign(id)}`;
export const readUnsubscribeToken = (token) => {
  const [id, sig] = String(token || "").split(".");
  if (!id || !sig || sig.length !== 32) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(id));
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? id : null;
};

/** Where the backend lives, for the unsubscribe link inside the email. */
export const apiBaseFor = (req) => {
  const fromEnv = process.env.BACKEND_URL || process.env.RENDER_EXTERNAL_URL || "";
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  if (!req) return "";
  const proto = String(req.headers["x-forwarded-proto"] || req.protocol || "https").split(",")[0];
  return `${proto}://${req.get("host")}`;
};

// ── who is due an email ──────────────────────────────────────────────────────────────────────────
const filterFor = (s, now = Date.now()) => {
  const quiet = new Date(now - s.inactiveDays * DAY);
  const cool = new Date(now - s.cooldownDays * DAY);
  const trackingOk = s.trackingSince && new Date(s.trackingSince) < quiet;      // "never seen" only counts once we have been watching long enough
  return {
    email: { $type: "string" },
    ownerId: null,
    suspended: { $ne: true },
    marketingOptOut: { $ne: true },
    nudgeCount: { $not: { $gte: s.maxEmails } },
    $and: [
      { $or: [{ lastSeenAt: { $lt: quiet } }, ...(trackingOk ? [{ lastSeenAt: null, createdAt: { $lt: quiet } }] : [])] },
      { $or: [{ lastNudgeAt: null }, { lastNudgeAt: { $lt: cool } }] },
    ],
  };
};

export const winbackStats = async () => {
  const s = await getWinback();
  const week = new Date(Date.now() - 7 * DAY);
  const [eligible, optedOut, sentWeek, total] = await Promise.all([
    UserRegister.countDocuments(filterFor(s)),
    UserRegister.countDocuments({ ownerId: null, marketingOptOut: true }),
    UserRegister.countDocuments({ lastNudgeAt: { $gte: week } }),
    UserRegister.aggregate([{ $group: { _id: null, n: { $sum: { $ifNull: ["$nudgeCount", 0] } } } }]),
  ]);
  return { settings: s, eligible, optedOut, sentLast7Days: sentWeek, sentTotal: total[0]?.n || 0, mailReady: mailConfigured() };
};

// ── the email ────────────────────────────────────────────────────────────────────────────────────
const button = (href, label) => `<a href="${esc(href)}" style="display:inline-block;background:#485EB0;color:#ffffff;text-decoration:none;font-weight:700;padding:13px 26px;border-radius:999px">${esc(label)}</a>`;

export const buildEmail = ({ name, hasInvoices, outstanding, openCount, site, unsubscribeUrl }) => {
  const first = esc(String(name || "there").split(" ")[0]);
  const subject = hasInvoices ? "Your Bookwisely is waiting for you" : "Your first GST invoice takes under a minute";
  const intro = hasInvoices
    ? `It has been a little while since you last opened Bookwisely.${outstanding > 0 ? ` You still have <b>${inr(outstanding)}</b> to collect across ${openCount} invoice${openCount === 1 ? "" : "s"}. A quick follow-up can bring that money in sooner.` : " Your customers, items and invoices are all still there, ready when you are."}`
    : "You created your Bookwisely account, but you have not made an invoice yet. The first one takes under a minute, and you do not have to type it all in.";
  const tips = hasInvoices
    ? ["Open <b>Follow-ups</b> to see who to chase today, with the WhatsApp message ready.", "Send a new invoice with a UPI QR code so customers can pay straight away.", "Paste a WhatsApp order and let <b>Smart fill</b> make the invoice for you."]
    : ["Try the <b>demo account</b>: one tap adds a sample customer, items and invoice you can look at and delete.", "Paste a WhatsApp order or add a photo of a bill and <b>Smart fill</b> fills in the invoice.", "Share it on WhatsApp with a UPI QR code so you get paid faster."];
  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;color:#121212;line-height:1.65">
    <div style="background:#485EB0;color:#ffffff;border-radius:16px 16px 0 0;padding:22px 28px">
      <div style="font-size:22px;font-weight:700">Bookwisely</div>
    </div>
    <div style="border:1px solid #e3e7f4;border-top:0;border-radius:0 0 16px 16px;padding:26px 28px">
      <p style="margin-top:0">Hi ${first},</p>
      <p>${intro}</p>
      <ul style="padding-left:20px">${tips.map((t) => `<li style="margin:6px 0">${t}</li>`).join("")}</ul>
<<<<<<< HEAD
      <p style="margin:26px 0">${button(`${site}/503/home`, hasInvoices ? "Open Bookwise" : "Make my first invoice")}</p>
      <p style="font-size:13px;color:#5b6377">Free to start, with paid plans from ₹75 a month. Just reply to this email if you need a hand.</p>
=======
      <p style="margin:26px 0">${button(`${site}/503/home`, hasInvoices ? "Open Bookwisely" : "Make my first invoice")}</p>
      <p style="font-size:13px;color:#5b6377">Free to start, with paid plans from ₹30 a month. Just reply to this email if you need a hand.</p>
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6
    </div>
    <p style="font-size:12px;color:#6b7390;text-align:center;margin-top:16px">You are receiving this because you have a Bookwisely account.${unsubscribeUrl ? ` <a href="${esc(unsubscribeUrl)}" style="color:#6b7390">Unsubscribe</a>` : ""}</p>
  </div>`;
  const text = [
    `Hi ${String(name || "there").split(" ")[0]},`, "",
    intro.replace(/<[^>]+>/g, ""), "",
    ...tips.map((t) => `- ${t.replace(/<[^>]+>/g, "")}`), "",
<<<<<<< HEAD
    `Open Bookwise: ${site}/503/home`, "",
    "Free to start, with paid plans from ₹75 a month.",
=======
    `Open Bookwisely: ${site}/503/home`, "",
    "Free to start, with paid plans from ₹30 a month.",
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6
    unsubscribeUrl ? `Unsubscribe: ${unsubscribeUrl}` : "",
  ].join("\n");
  return { subject, html, text };
};

const factsFor = async (user) => {
  const list = await invoice.find({ userId: user._id, status: { $ne: "cancelled" }, isDemo: { $ne: true } })
    .select("totalAmount paidAmount payments").lean();
  let outstanding = 0, openCount = 0;
  for (const inv of list) { const b = balanceOf(inv); if (b > 0) { outstanding += b; openCount += 1; } }
  return { hasInvoices: list.length > 0, outstanding, openCount };
};

const sendOne = async (user, { site, apiBase }) => {
  const facts = await factsFor(user);
  const unsubscribeUrl = apiBase ? `${apiBase}/api/public/unsubscribe/${unsubscribeToken(user._id)}` : "";
  const mail = buildEmail({ name: user.name, ...facts, site, unsubscribeUrl });
  await sendMail({ to: user.email, subject: mail.subject, html: mail.html, text: mail.text, fromName: "Bookwisely" });
};

/**
 * Sends the emails that are due. `force` is for the admin's "send now" button (works even when the automatic
 * switch is off, and at any hour). Returns { eligible, sent, failed }.
 */
export const runWinback = async ({ max = 40, force = false, apiBase = "", siteHint = "" } = {}) => {
  if (!mailConfigured()) return { eligible: 0, sent: 0, failed: 0, reason: "Email is not set up on the server" };
  const s = await getWinback();
  if (!force && !s.enabled) return { eligible: 0, sent: 0, failed: 0 };
  const hour = istHour();
  if (!force && (hour < 10 || hour >= 20)) return { eligible: 0, sent: 0, failed: 0 };

  const site = siteOrigin(siteHint) || "https://bookwisely.in";
  const due = await UserRegister.find(filterFor(s)).sort({ lastSeenAt: 1 }).limit(max).select("name email nudgeCount lastNudgeAt");
  let sent = 0, failed = 0;
  for (const u of due) {
    // claim first, so two server instances never email the same person twice
    const claim = await UserRegister.updateOne(
      { _id: u._id, lastNudgeAt: u.lastNudgeAt ?? null, marketingOptOut: { $ne: true } },
      { $set: { lastNudgeAt: new Date() }, $inc: { nudgeCount: 1 } },
    );
    if (!claim.modifiedCount) continue;
    try { await sendOne(u, { site, apiBase }); sent += 1; }
    catch (err) {
      failed += 1;
      console.error("win-back email failed:", err.message);
      await UserRegister.updateOne({ _id: u._id }, { $set: { lastNudgeAt: u.lastNudgeAt ?? null }, $inc: { nudgeCount: -1 } }).catch(() => {});
    }
    await new Promise((r) => setTimeout(r, 400));          // gentle on the mail server
  }
  return { eligible: due.length, sent, failed };
};

/** A sample email sent only to the address you give, changing nothing. */
export const sendWinbackTest = async ({ to, variant = "new", apiBase = "", siteHint = "" }) => {
  const site = siteOrigin(siteHint) || "https://bookwisely.in";
  const hasInvoices = variant === "active";
  const mail = buildEmail({ name: "Anil Sharma", hasInvoices, outstanding: hasInvoices ? 12500 : 0, openCount: hasInvoices ? 3 : 0, site, unsubscribeUrl: apiBase ? `${apiBase}/api/public/unsubscribe/test` : "" });
  await sendMail({ to, subject: `[Test] ${mail.subject}`, html: mail.html, text: mail.text, fromName: "Bookwisely" });
};

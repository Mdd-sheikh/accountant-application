// What a referral partner can do: apply, sign in, see their numbers, save bank details and ask for a payout.
// Partners never see a customer's email, phone or full name, and never get another partner's data.

import bcrypt from "bcrypt";
import crypto from "crypto";
import validator from "validator";
import { Partner, Commission, Payout } from "../models/partner.js";
import { UserRegister } from "../models/User.js";
import { signPartnerToken } from "../middleware/partnerAuth.js";
import { getProgram } from "../utils/partnerProgram.js";
import {
  balances, bankHint, cleanCode, maskName, normPhone, panHint, payoutMath, seal, validCode, validateBank,
} from "../utils/partnerTools.js";
import { mailConfigured, sendMail } from "../utils/mailer.js";
import { siteOrigin } from "../utils/origin.js";

const fail = (res, status, message) => res.status(status).json({ success: false, message });
const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");
const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const BANK_CHANGE_WAIT_MS = 24 * 3600 * 1000;       // after changing existing bank details, no payout for a day

const publicPartner = (p, program) => ({
  id: p._id,
  name: p.name,
  email: p.email,
  phone: p.phone,
  status: p.status,
  code: p.status === "approved" ? p.code : null,
  commissionPercent: p.commissionPercent ?? program?.commissionPercent,
  rejectionReason: p.status === "rejected" ? p.rejectionReason : undefined,
  suspendedReason: p.status === "suspended" ? p.suspendedReason : undefined,
  bankHint: p.bankHint || "",
  panHint: p.panHint || "",
  createdAt: p.createdAt,
});

// ============ GET /api/partner/program  (public: what the programme pays) ============
export const programInfo = async (_req, res) => {
  const p = await getProgram();
  res.status(200).json({ success: true, program: { enabled: p.enabled, commissionPercent: p.commissionPercent, holdDays: p.holdDays, minPayout: p.minPayout, tdsPercent: p.tdsPercent } });
};

// ============ POST /api/partner/click  { code }  (public: counts a visit to a partner's link) ============
export const trackClick = async (req, res) => {
  try {
    const code = cleanCode(req.body?.code);
    if (validCode(code)) await Partner.updateOne({ code, status: "approved" }, { $inc: { clicks: 1 } });
  } catch { /* a counter must never break the page */ }
  res.status(200).json({ success: true });
};

// ============ POST /api/partner/register ============
export const register = async (req, res) => {
  try {
    const program = await getProgram();
    if (!program.enabled) return fail(res, 403, "The partner programme is not taking new partners right now.");

    const name = String(req.body.name || "").trim().replace(/\s+/g, " ");
    const email = String(req.body.email || "").trim().toLowerCase();
    const phone = normPhone(req.body.phone);
    const password = String(req.body.password || "");
    const channel = String(req.body.channel || "").trim().slice(0, 400);
    const link = String(req.body.link || "").trim().slice(0, 200);

    if (name.length < 2 || name.length > 80) return fail(res, 400, "Please enter your full name.");
    if (!validator.isEmail(email)) return fail(res, 400, "Please enter a valid email address.");
    if (phone.length !== 10) return fail(res, 400, "Please enter a 10 digit mobile number.");
    if (password.length < 10) return fail(res, 400, "Password must be at least 10 characters.");
    if (channel.length < 10) return fail(res, 400, "Tell us in a sentence or two how you will share Bookwise (for example: my YouTube channel, my accounting clients).");
    if (link && !/^https?:\/\/\S+$/i.test(link)) return fail(res, 400, "The link must start with http:// or https://");
    if (req.body.terms !== true) return fail(res, 400, "Please accept the partner terms to continue.");

    if (await Partner.exists({ email })) return fail(res, 409, "This email is already registered as a partner. Please sign in.");

    const partner = await Partner.create({
      name, email, phone, channel, link,
      password: await bcrypt.hash(password, 10),
      acceptedTermsAt: new Date(),
    });
    res.status(201).json({ success: true, message: "Application received. We will review it and email you.", token: signPartnerToken(partner), partner: publicPartner(partner, program) });
  } catch (error) {
    if (error?.code === 11000) return fail(res, 409, "This email is already registered as a partner. Please sign in.");
    console.error("PARTNER REGISTER ERROR 👉", error.message);
    fail(res, 500, "Something went wrong. Please try again.");
  }
};

// ============ POST /api/partner/login ============
export const login = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const partner = await Partner.findOne({ email }).select("+password");
    const ok = partner && await bcrypt.compare(String(req.body.password || ""), partner.password);
    if (!ok) return fail(res, 401, "Incorrect email or password.");     // one message for both, so emails cannot be guessed
    Partner.updateOne({ _id: partner._id }, { lastLoginAt: new Date() }).catch(() => {});
    res.status(200).json({ success: true, token: signPartnerToken(partner), partner: publicPartner(partner, await getProgram()) });
  } catch (error) {
    console.error("PARTNER LOGIN ERROR 👉", error.message);
    fail(res, 500, "Login failed. Please try again.");
  }
};

// ============ POST /api/partner/forgot  and  /reset ============
export const forgot = async (req, res) => {
  const generic = { success: true, message: "If that email is registered, a reset link is on its way. It works for one hour." };
  try {
    if (!mailConfigured()) return fail(res, 501, "Password reset by email isn't set up yet. Please contact support.");
    const email = String(req.body.email || "").trim().toLowerCase();
    const partner = validator.isEmail(email) ? await Partner.findOne({ email }) : null;
    const origin = siteOrigin(req.body.baseUrl);
    if (partner && origin) {
      const token = crypto.randomBytes(32).toString("hex");
      partner.resetTokenHash = sha(token);
      partner.resetExpires = new Date(Date.now() + 3600 * 1000);
      await partner.save();
      const link = `${origin}/partner?reset=${token}`;
      await sendMail({
        to: partner.email,
        subject: "Reset your Bookwise partner password",
        text: `Hello ${partner.name},\n\nUse this link to choose a new password (valid for one hour):\n${link}\n\nIf you did not ask for this, ignore this email.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#111936;line-height:1.6"><p>Hello ${esc(partner.name)},</p><p>Use the button below to choose a new password. The link works for one hour.</p><p><a href="${link}" style="background:#2a6ef5;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block">Reset password</a></p><p style="color:#6b7390;font-size:13px">If you did not ask for this, ignore this email.</p></div>`,
      });
    }
  } catch (error) { console.error("PARTNER FORGOT ERROR 👉", error.message); }
  res.status(200).json(generic);
};

export const reset = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!/^[a-f0-9]{64}$/.test(String(token || ""))) return fail(res, 400, "This reset link is not valid.");
    if (String(newPassword || "").length < 10) return fail(res, 400, "Password must be at least 10 characters.");
    const partner = await Partner.findOne({ resetTokenHash: sha(token), resetExpires: { $gt: new Date() } }).select("+resetTokenHash +resetExpires");
    if (!partner) return fail(res, 400, "This reset link has expired. Please ask for a new one.");
    partner.password = await bcrypt.hash(String(newPassword), 10);
    partner.resetTokenHash = undefined;
    partner.resetExpires = undefined;
    await partner.save();
    res.status(200).json({ success: true, message: "Password changed. You can sign in now." });
  } catch (error) {
    console.error("PARTNER RESET ERROR 👉", error.message);
    fail(res, 500, "Something went wrong. Please try again.");
  }
};

// ============ GET /api/partner/me ============
export const me = async (req, res) => res.status(200).json({ success: true, partner: publicPartner(req.partner, await getProgram()) });

// ============ GET /api/partner/dashboard ============
export const dashboard = async (req, res) => {
  try {
    const p = req.partner;
    const program = await getProgram();
    const [commissions, payouts, signups, recent, openPayout] = await Promise.all([
      Commission.find({ partnerId: p._id }).sort({ createdAt: -1 }).limit(500).lean(),
      Payout.find({ partnerId: p._id }).sort({ createdAt: -1 }).limit(50).lean(),
      UserRegister.countDocuments({ referredBy: p._id }),
      UserRegister.find({ referredBy: p._id }).sort({ createdAt: -1 }).limit(100).select("name createdAt").lean(),
      Payout.exists({ partnerId: p._id, status: "requested" }),
    ]);

    // names for the commission rows (masked), including customers older than the "recent signups" list
    const have = new Map(recent.map((u) => [String(u._id), u]));
    const missing = commissions.map((c) => c.referredUserId).filter((id) => !have.has(String(id)));
    if (missing.length) (await UserRegister.find({ _id: { $in: missing } }).select("name createdAt").lean()).forEach((u) => have.set(String(u._id), u));

    const byUser = new Map(commissions.map((c) => [String(c.referredUserId), c]));
    const bal = balances(commissions);
    const live = commissions.filter((c) => c.status !== "reversed");

    const waitUntil = p.bankLockedUntil && p.bankLockedUntil > new Date() ? p.bankLockedUntil : null;

    res.status(200).json({
      success: true,
      partner: publicPartner(p, program),
      program: { commissionPercent: p.commissionPercent ?? program.commissionPercent, holdDays: program.holdDays, minPayout: program.minPayout, tdsPercent: program.tdsPercent },
      stats: { clicks: p.clicks || 0, signups, customers: live.length, earned: live.reduce((s, c) => s + c.amount, 0) / 100 },
      balance: {
        ready: bal.ready / 100, hold: bal.hold / 100, requested: bal.requested / 100, paid: bal.paid / 100,
        canRequest: p.status === "approved" && !openPayout && bal.ready >= program.minPayout * 100 && !!p.bankHint && !waitUntil,
        hasBank: !!p.bankHint,
        hasOpenRequest: !!openPayout,
        bankWaitUntil: waitUntil,
      },
      referrals: recent.map((u) => {
        const c = byUser.get(String(u._id));
        return { name: maskName(u.name), joined: u.createdAt, status: !c ? "signed_up" : c.status === "reversed" ? "refunded" : "paid" };
      }),
      commissions: commissions.slice(0, 100).map((c) => ({
        id: c._id, customer: maskName(have.get(String(c.referredUserId))?.name), plan: c.plan, cycle: c.cycle,
        paid: c.base / 100, percent: c.percent, amount: c.amount / 100, status: c.status, date: c.createdAt, availableOn: c.availableOn,
      })),
      payouts: payouts.map((x) => ({ id: x._id, amount: x.amount / 100, tds: x.tds / 100, net: x.net / 100, status: x.status, utr: x.utr, date: x.createdAt, paidAt: x.paidAt, rejectedReason: x.rejectedReason })),
    });
  } catch (error) {
    console.error("PARTNER DASHBOARD ERROR 👉", error.message);
    fail(res, 500, "Could not load your dashboard.");
  }
};

// ============ PUT /api/partner/bank  { holder, account, ifsc, upi, pan, password } ============
export const saveBank = async (req, res) => {
  try {
    const partner = await Partner.findById(req.partner._id).select("+password +bankEnc");
    // saving where money goes needs the password again, so a borrowed session cannot redirect the payout
    if (!(await bcrypt.compare(String(req.body.password || ""), partner.password))) return fail(res, 403, "Enter your account password to save bank details.");

    const r = validateBank(req.body);
    if (r.error) return fail(res, 400, r.error);

    const hadBank = !!partner.bankEnc;
    partner.bankEnc = seal(r.value);
    partner.bankHint = bankHint(r.value);
    partner.panHint = panHint(r.value.pan);
    partner.bankUpdatedAt = new Date();
    partner.bankLockedUntil = hadBank ? new Date(Date.now() + BANK_CHANGE_WAIT_MS) : undefined;   // changing existing details pauses payouts for 24 hours
    await partner.save();
    res.status(200).json({ success: true, message: hadBank ? "Bank details updated. For safety, payouts are paused for 24 hours after a change." : "Bank details saved.", bankHint: partner.bankHint, panHint: partner.panHint });
  } catch (error) {
    console.error("PARTNER BANK ERROR 👉", error.message);
    fail(res, 500, "Could not save the bank details.");
  }
};

// ============ POST /api/partner/payout ============
export const requestPayout = async (req, res) => {
  let payout = null;
  try {
    const program = await getProgram();
    const partner = await Partner.findById(req.partner._id).select("+bankEnc");
    if (!partner.bankEnc) return fail(res, 400, "Add your bank details first.");
    if (partner.bankLockedUntil && partner.bankLockedUntil > new Date()) {
      return fail(res, 400, "You changed your bank details recently. For safety, payouts open again 24 hours after the change.");
    }
    if (await Payout.exists({ partnerId: partner._id, status: "requested" })) return fail(res, 409, "You already have a payout waiting to be paid.");

    const rows = await Commission.find({ partnerId: partner._id, status: "pending", payoutId: null, availableOn: { $lte: new Date() } }).select("_id amount").lean();
    const gross = rows.reduce((s, c) => s + c.amount, 0);
    if (gross < program.minPayout * 100) return fail(res, 400, `You can withdraw once you have ₹${program.minPayout} ready. You have ₹${(gross / 100).toFixed(2)} ready now.`);

    const { tds, net } = payoutMath(gross, program.tdsPercent);
    payout = await Payout.create({ partnerId: partner._id, amount: gross, tdsPercent: program.tdsPercent, tds, net, count: rows.length, bankEnc: partner.bankEnc, bankHint: partner.bankHint });

    // lock exactly those commissions to this payout; if any changed meanwhile (reversed, taken by another request), undo
    const ids = rows.map((r) => r._id);
    const r = await Commission.updateMany({ _id: { $in: ids }, status: "pending", payoutId: null }, { $set: { status: "in_payout", payoutId: payout._id } });
    if (r.modifiedCount !== ids.length) {
      await Commission.updateMany({ payoutId: payout._id }, { $set: { status: "pending", payoutId: null } });
      await Payout.deleteOne({ _id: payout._id });
      return fail(res, 409, "Your balance just changed. Please try again.");
    }
    res.status(201).json({ success: true, message: `Payout of ₹${(net / 100).toFixed(2)} requested. We will transfer it to your bank and update this page.` });
  } catch (error) {
    if (error?.code === 11000) return fail(res, 409, "You already have a payout waiting to be paid.");
    if (payout) {                                  // undo a half-made request so no commission stays locked
      await Commission.updateMany({ payoutId: payout._id, status: "in_payout" }, { $set: { status: "pending", payoutId: null } }).catch(() => {});
      await Payout.deleteOne({ _id: payout._id, status: "requested" }).catch(() => {});
    }
    console.error("PARTNER PAYOUT ERROR 👉", error.message);
    fail(res, 500, "Could not request the payout. Please try again.");
  }
};

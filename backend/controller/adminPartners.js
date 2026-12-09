// Super admin: approve partners, watch their referrals, pay or reject payouts, take back a commission,
// and set the programme's rules. Every change goes to the audit log.

import mongoose from "mongoose";
import { Partner, Commission, Payout } from "../models/partner.js";
import { UserRegister } from "../models/User.js";
import { AdminLog } from "../models/AdminLog.js";
import { getProgram, saveProgram, uniqueCode } from "../utils/partnerProgram.js";
import { balances, open, validateProgram } from "../utils/partnerTools.js";
import { mailConfigured, sendMail } from "../utils/mailer.js";
import { siteOrigin } from "../utils/origin.js";

const fail = (res, status, message) => res.status(status).json({ success: false, message });
const audit = (req, action, detail) =>
  AdminLog.create({ adminEmail: req.admin?.email, action, detail, ip: req.headers["x-forwarded-for"]?.split(",")[0] || req.ip }).catch(() => {});
const validId = (id) => mongoose.isValidObjectId(id);
const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const rs = (paise) => `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Email to a partner. Best effort: a failed email never undoes the admin's decision. */
const tell = async (req, partner, subject, paragraphs) => {
  try {
    if (!mailConfigured() || !partner?.email) return;
    const origin = siteOrigin(req.headers.origin) || "";
    const link = origin ? `${origin}/partner` : "";
    await sendMail({
      to: partner.email,
      subject,
      text: `Hello ${partner.name},\n\n${paragraphs.join("\n\n")}${link ? `\n\nYour partner dashboard: ${link}` : ""}\n\nBookwise partner team`,
      html: `<div style="font-family:Arial,sans-serif;max-width:540px;margin:auto;color:#111936;line-height:1.6"><p>Hello ${esc(partner.name)},</p>${paragraphs.map((t) => `<p>${esc(t)}</p>`).join("")}${link ? `<p><a href="${link}" style="background:#2a6ef5;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block">Open your dashboard</a></p>` : ""}<p style="color:#6b7390;font-size:13px">Bookwise partner team</p></div>`,
    });
  } catch (e) { console.error("PARTNER MAIL ERROR 👉", e.message); }
};

// ============ GET /api/admin/partners/summary ============
export const partnerSummary = async (_req, res) => {
  try {
    const [byStatus, owed, openPayouts, paid] = await Promise.all([
      Partner.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
      Commission.aggregate([{ $match: { status: { $in: ["pending", "in_payout"] } } }, { $group: { _id: "$status", amount: { $sum: "$amount" } } }]),
      Payout.aggregate([{ $match: { status: "requested" } }, { $group: { _id: null, n: { $sum: 1 }, net: { $sum: "$net" } } }]),
      Commission.aggregate([{ $match: { status: "paid" } }, { $group: { _id: null, amount: { $sum: "$amount" } } }]),
    ]);
    const n = Object.fromEntries(byStatus.map((r) => [r._id, r.n]));
    const o = Object.fromEntries(owed.map((r) => [r._id, r.amount]));
    res.status(200).json({
      success: true,
      partners: { pending: n.pending || 0, approved: n.approved || 0, rejected: n.rejected || 0, suspended: n.suspended || 0 },
      payoutsWaiting: openPayouts[0]?.n || 0,
      payoutsWaitingAmount: (openPayouts[0]?.net || 0) / 100,
      owed: ((o.pending || 0) + (o.in_payout || 0)) / 100,
      paidOut: (paid[0]?.amount || 0) / 100,
    });
  } catch (e) { console.error("PARTNER SUMMARY ERROR 👉", e.message); fail(res, 500, "Could not load the summary."); }
};

// ============ GET /api/admin/partners?status=&q=&page= ============
export const listPartners = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = 20;
    const filter = {};
    if (["pending", "approved", "rejected", "suspended"].includes(req.query.status)) filter.status = req.query.status;
    const q = String(req.query.q || "").trim().slice(0, 60);
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: rx }, { email: rx }, { code: rx }, { phone: rx }];
    }
    const [total, rows] = await Promise.all([
      Partner.countDocuments(filter),
      Partner.find(filter).sort({ status: 1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    ]);
    const ids = rows.map((p) => p._id);
    const [comm, signups] = await Promise.all([
      Commission.find({ partnerId: { $in: ids } }).select("partnerId status amount availableOn").lean(),
      UserRegister.aggregate([{ $match: { referredBy: { $in: ids } } }, { $group: { _id: "$referredBy", n: { $sum: 1 } } }]),
    ]);
    const su = new Map(signups.map((s) => [String(s._id), s.n]));
    const partners = rows.map((p) => {
      const mine = comm.filter((c) => String(c.partnerId) === String(p._id));
      const b = balances(mine);
      return {
        id: p._id, name: p.name, email: p.email, phone: p.phone, status: p.status, code: p.code, channel: p.channel, link: p.link,
        commissionPercent: p.commissionPercent, clicks: p.clicks || 0, createdAt: p.createdAt, approvedAt: p.approvedAt,
        signups: su.get(String(p._id)) || 0, customers: mine.filter((c) => c.status !== "reversed").length,
        ready: b.ready / 100, hold: b.hold / 100, requested: b.requested / 100, paid: b.paid / 100,
      };
    });
    res.status(200).json({ success: true, partners, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (e) { console.error("PARTNER LIST ERROR 👉", e.message); fail(res, 500, "Could not load partners."); }
};

// ============ GET /api/admin/partners/:id ============
export const getPartner = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, 404, "Partner not found");
    const p = await Partner.findById(req.params.id).lean();
    if (!p) return fail(res, 404, "Partner not found");
    const [commissions, payouts, users] = await Promise.all([
      Commission.find({ partnerId: p._id }).sort({ createdAt: -1 }).limit(200).lean(),
      Payout.find({ partnerId: p._id }).sort({ createdAt: -1 }).limit(50).lean(),
      UserRegister.find({ referredBy: p._id }).sort({ createdAt: -1 }).limit(200).select("name email phone createdAt").lean(),
    ]);
    const byUser = new Map(commissions.map((c) => [String(c.referredUserId), c]));
    const b = balances(commissions);
    res.status(200).json({
      success: true,
      partner: { id: p._id, name: p.name, email: p.email, phone: p.phone, status: p.status, code: p.code, channel: p.channel, link: p.link, commissionPercent: p.commissionPercent, clicks: p.clicks || 0, createdAt: p.createdAt, approvedAt: p.approvedAt, approvedBy: p.approvedBy, rejectionReason: p.rejectionReason, suspendedReason: p.suspendedReason, bankHint: p.bankHint, panHint: p.panHint, lastLoginAt: p.lastLoginAt, acceptedTermsAt: p.acceptedTermsAt },
      balance: { ready: b.ready / 100, hold: b.hold / 100, requested: b.requested / 100, paid: b.paid / 100, reversed: b.reversed / 100 },
      // the admin sees real details, so a self-made or fake referral is easy to spot
      referrals: users.map((u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, joined: u.createdAt, commission: byUser.get(String(u._id))?.status || null })),
      commissions: commissions.map((c) => ({ id: c._id, plan: c.plan, cycle: c.cycle, paid: c.base / 100, percent: c.percent, amount: c.amount / 100, status: c.status, date: c.createdAt, availableOn: c.availableOn, paymentId: c.paymentId, reversedReason: c.reversedReason })),
      payouts: payouts.map((x) => ({ id: x._id, amount: x.amount / 100, tds: x.tds / 100, net: x.net / 100, status: x.status, utr: x.utr, date: x.createdAt, paidAt: x.paidAt, rejectedReason: x.rejectedReason })),
    });
  } catch (e) { console.error("PARTNER DETAIL ERROR 👉", e.message); fail(res, 500, "Could not load this partner."); }
};

// ============ PUT /api/admin/partners/:id/approve ============
export const approvePartner = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, 404, "Partner not found");
    const p = await Partner.findById(req.params.id);
    if (!p) return fail(res, 404, "Partner not found");
    if (!["pending", "rejected"].includes(p.status)) return fail(res, 400, `This partner is already ${p.status}.`);
    if (!p.code) p.code = await uniqueCode(p.name);
    p.status = "approved";
    p.approvedAt = new Date();
    p.approvedBy = req.admin?.email;
    p.rejectionReason = undefined;
    await p.save();
    audit(req, "Approved partner", `${p.name} (${p.email}) → code ${p.code}`);
    tell(req, p, "You are approved as a Bookwise partner", [`Good news: your partner application is approved. Your referral code is ${p.code}.`, "Sign in to your dashboard to copy your referral link. You earn commission when someone who signs up through your link pays for a plan."]);
    res.status(200).json({ success: true, message: `Approved. Referral code: ${p.code}`, code: p.code });
  } catch (e) { console.error("PARTNER APPROVE ERROR 👉", e.message); fail(res, 500, "Could not approve."); }
};

// ============ PUT /api/admin/partners/:id/reject  { reason } ============
export const rejectPartner = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, 404, "Partner not found");
    const reason = String(req.body.reason || "").trim().slice(0, 300);
    if (reason.length < 3) return fail(res, 400, "Write a short reason. The partner will see it.");
    const p = await Partner.findOneAndUpdate({ _id: req.params.id, status: "pending" }, { $set: { status: "rejected", rejectionReason: reason } }, { new: true });
    if (!p) return fail(res, 400, "Only an application that is waiting can be rejected.");
    audit(req, "Rejected partner", `${p.name} (${p.email}): ${reason}`);
    tell(req, p, "About your Bookwise partner application", ["Thank you for applying. We are not able to approve your application right now.", `Reason: ${reason}`]);
    res.status(200).json({ success: true, message: "Application rejected." });
  } catch (e) { console.error("PARTNER REJECT ERROR 👉", e.message); fail(res, 500, "Could not reject."); }
};

// ============ PUT /api/admin/partners/:id/suspend  { reason }   and   /unsuspend ============
export const suspendPartner = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, 404, "Partner not found");
    const reason = String(req.body.reason || "").trim().slice(0, 300);
    if (reason.length < 3) return fail(res, 400, "Write a short reason.");
    const p = await Partner.findOneAndUpdate({ _id: req.params.id, status: "approved" }, { $set: { status: "suspended", suspendedReason: reason } }, { new: true });
    if (!p) return fail(res, 400, "Only an approved partner can be suspended.");
    audit(req, "Suspended partner", `${p.name} (${p.email}): ${reason}`);
    tell(req, p, "Your Bookwise partner account is paused", ["Your partner account is paused, so no new commission is earned and payouts are on hold.", `Reason: ${reason}`, "Reply to this email if you think this is a mistake."]);
    res.status(200).json({ success: true, message: "Partner suspended. They earn nothing new until you restore them." });
  } catch (e) { console.error("PARTNER SUSPEND ERROR 👉", e.message); fail(res, 500, "Could not suspend."); }
};

export const unsuspendPartner = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, 404, "Partner not found");
    const p = await Partner.findOneAndUpdate({ _id: req.params.id, status: "suspended" }, { $set: { status: "approved" }, $unset: { suspendedReason: 1 } }, { new: true });
    if (!p) return fail(res, 400, "This partner is not suspended.");
    audit(req, "Restored partner", `${p.name} (${p.email})`);
    res.status(200).json({ success: true, message: "Partner restored." });
  } catch (e) { fail(res, 500, "Could not restore."); }
};

// ============ PUT /api/admin/partners/:id/rate  { percent }  (empty = use the programme rate) ============
export const setPartnerRate = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, 404, "Partner not found");
    const raw = req.body.percent;
    let percent = null;
    if (raw !== null && raw !== undefined && raw !== "") {
      percent = Math.round(Number(raw) * 100) / 100;
      if (!Number.isFinite(percent) || percent < 1 || percent > 50) return fail(res, 400, "The rate must be between 1% and 50%.");
    }
    const p = await Partner.findByIdAndUpdate(req.params.id, { $set: { commissionPercent: percent } }, { new: true });
    if (!p) return fail(res, 404, "Partner not found");
    audit(req, "Changed partner rate", `${p.name}: ${percent === null ? "programme rate" : `${percent}%`} (applies to payments from now on)`);
    res.status(200).json({ success: true, message: percent === null ? "Now using the programme rate." : `Rate set to ${percent}% for new payments.` });
  } catch (e) { fail(res, 500, "Could not change the rate."); }
};

// ============ PUT /api/admin/partner-commissions/:id/reverse  { reason } ============
export const reverseCommission = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, 404, "Commission not found");
    const reason = String(req.body.reason || "").trim().slice(0, 300);
    if (reason.length < 3) return fail(res, 400, "Write a short reason (for example: refunded, or self-referral).");
    const c = await Commission.findOneAndUpdate({ _id: req.params.id, status: "pending" }, { $set: { status: "reversed", reversedAt: new Date(), reversedReason: reason } }, { new: true });
    if (!c) {
      const now = await Commission.findById(req.params.id).select("status").lean();
      if (!now) return fail(res, 404, "Commission not found");
      return fail(res, 400, now.status === "in_payout" ? "This commission is in a payout request. Reject that payout first, then reverse it." : now.status === "paid" ? "This commission was already paid out, so it cannot be reversed here." : "It is already reversed.");
    }
    audit(req, "Reversed commission", `${rs(c.amount)} (order ${c.orderId}): ${reason}`);
    res.status(200).json({ success: true, message: "Commission reversed." });
  } catch (e) { console.error("PARTNER REVERSE ERROR 👉", e.message); fail(res, 500, "Could not reverse."); }
};

// ============ GET /api/admin/partner-payouts?status= ============
export const listPayouts = async (req, res) => {
  try {
    const status = ["requested", "paid", "rejected"].includes(req.query.status) ? req.query.status : "requested";
    const rows = await Payout.find({ status }).sort({ createdAt: status === "requested" ? 1 : -1 }).limit(100).select("+bankEnc").lean();
    const partners = new Map((await Partner.find({ _id: { $in: rows.map((r) => r.partnerId) } }).select("name email phone code status").lean()).map((p) => [String(p._id), p]));
    res.status(200).json({
      success: true,
      payouts: rows.map((x) => {
        const p = partners.get(String(x.partnerId));
        return {
          id: x._id, partnerId: x.partnerId, partner: p ? { name: p.name, email: p.email, phone: p.phone, code: p.code, status: p.status } : null,
          amount: x.amount / 100, tdsPercent: x.tdsPercent, tds: x.tds / 100, net: x.net / 100, count: x.count, status: x.status,
          date: x.createdAt, paidAt: x.paidAt, utr: x.utr, rejectedReason: x.rejectedReason, bankHint: x.bankHint,
          // the full bank details are shown only while there is still money to send
          bank: status === "requested" ? open(x.bankEnc) : undefined,
        };
      }),
    });
  } catch (e) { console.error("PARTNER PAYOUTS ERROR 👉", e.message); fail(res, 500, "Could not load payouts."); }
};

// ============ PUT /api/admin/partner-payouts/:id/paid  { utr } ============
export const markPayoutPaid = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, 404, "Payout not found");
    const utr = String(req.body.utr || "").trim().slice(0, 40);
    if (utr.length < 6) return fail(res, 400, "Enter the bank transaction reference (UTR) of the transfer.");
    const x = await Payout.findOneAndUpdate({ _id: req.params.id, status: "requested" }, { $set: { status: "paid", utr, paidAt: new Date(), processedBy: req.admin?.email } }, { new: true });
    if (!x) return fail(res, 400, "This payout is not waiting to be paid (it may already be paid or rejected).");
    await Commission.updateMany({ payoutId: x._id, status: "in_payout" }, { $set: { status: "paid" } });
    const p = await Partner.findById(x.partnerId);
    audit(req, "Paid partner", `${p?.name} (${p?.email}): ${rs(x.net)} net, UTR ${utr}`);
    tell(req, p, "Your Bookwise payout was sent", [`We sent ${rs(x.net)} to your bank account (${x.bankHint}).`, x.tds > 0 ? `Tax held back (TDS ${x.tdsPercent}%): ${rs(x.tds)}.` : "", `Bank reference (UTR): ${utr}`].filter(Boolean));
    res.status(200).json({ success: true, message: "Marked as paid." });
  } catch (e) { console.error("PARTNER PAY ERROR 👉", e.message); fail(res, 500, "Could not mark as paid."); }
};

// ============ PUT /api/admin/partner-payouts/:id/reject  { reason } ============
export const rejectPayout = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, 404, "Payout not found");
    const reason = String(req.body.reason || "").trim().slice(0, 300);
    if (reason.length < 3) return fail(res, 400, "Write a short reason. The partner will see it.");
    const x = await Payout.findOneAndUpdate({ _id: req.params.id, status: "requested" }, { $set: { status: "rejected", rejectedReason: reason, processedBy: req.admin?.email } }, { new: true });
    if (!x) return fail(res, 400, "This payout is not waiting to be paid.");
    await Commission.updateMany({ payoutId: x._id, status: "in_payout" }, { $set: { status: "pending", payoutId: null } });     // the money goes back to their balance
    const p = await Partner.findById(x.partnerId);
    audit(req, "Rejected partner payout", `${p?.name} (${p?.email}): ${rs(x.net)}: ${reason}`);
    tell(req, p, "Your Bookwise payout needs attention", [`We could not send your payout of ${rs(x.net)}.`, `Reason: ${reason}`, "The amount is back in your balance. Please check your details and request it again."]);
    res.status(200).json({ success: true, message: "Payout rejected. The money is back in the partner's balance." });
  } catch (e) { console.error("PARTNER PAYOUT REJECT ERROR 👉", e.message); fail(res, 500, "Could not reject."); }
};

// ============ GET / PUT /api/admin/partner-settings ============
export const getProgramSettings = async (_req, res) => res.status(200).json({ success: true, program: await getProgram() });

export const saveProgramSettings = async (req, res) => {
  try {
    const r = validateProgram(req.body);
    if (r.error) return fail(res, 400, r.error);
    await saveProgram(r.value);
    audit(req, "Changed partner programme", `${r.value.enabled ? "On" : "Off"} · ${r.value.commissionPercent}% · hold ${r.value.holdDays} days · minimum ₹${r.value.minPayout} · TDS ${r.value.tdsPercent}%`);
    res.status(200).json({ success: true, message: "Saved. It applies to new payments from now on.", program: r.value });
  } catch (e) { fail(res, 500, "Could not save."); }
};

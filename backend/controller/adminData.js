// Super-admin actions: sign in, look at users, change a user's plan, suspend, subscriptions, payments, activity,
// plan prices and limits, the site announcement, and a health check. Every change is written to the audit log.

import mongoose from "mongoose";
import { UserRegister } from "../models/User.js";
import Subscription from "../models/subscription.js";
import Activity from "../models/activity.js";
import invoice from "../models/invoice.js";
import companymodel from "../models/company.js";
import { Customer } from "../models/customer.js";
import { Item } from "../models/item.js";
import { Expense } from "../models/expense.js";
import Purchase from "../models/purchase.js";
import { AdminLog } from "../models/AdminLog.js";
import { PLANS, PLAN_ORDER, FEATURE_MIN, ADVANCED, periodEnd, isEnforced } from "../utils/plans.js";
import { validatePlanSettings, applyPlanSettings, resetPlanSettings, setSetting, getSetting, DEFAULT_PLANS, DEFAULT_FEATURE_MIN, loadSettings } from "../utils/settings.js";
import { adminConfigured, checkAdminLogin, signAdminToken } from "../middleware/adminAuth.js";
import { mailConfigured } from "../utils/mailer.js";
import { aiProvider, aiModel } from "../utils/ai.js";
import { whatsappConfigured } from "../utils/whatsapp.js";
import { razorpayConfigured, razorpayMode } from "../utils/razorpay.js";

const OWNERS = { ownerId: { $exists: false } };
const isId = (id) => mongoose.isValidObjectId(id);
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const fail = (res, status, message, extra = {}) => res.status(status).json({ success: false, message, ...extra });
const page = (q, max = 100) => ({ page: Math.max(1, parseInt(q.page) || 1), limit: Math.min(max, Math.max(5, parseInt(q.limit) || 20)) });

const audit = (req, action, detail, targetUserId) =>
  AdminLog.create({ adminEmail: req.admin?.email, action, detail, targetUserId, ip: req.headers["x-forwarded-for"]?.split(",")[0] || req.ip }).catch(() => {});

// ───────────────────────────── sign in ─────────────────────────────
export const adminLogin = async (req, res) => {
  try {
    if (!adminConfigured()) return fail(res, 503, "Admin access is not set up on this server yet. Add ADMIN_EMAIL and ADMIN_PASSWORD to the server's environment.", { code: "ADMIN_OFF" });
    const ok = await checkAdminLogin(req.body.email, req.body.password);
    if (!ok) {
      await new Promise((r) => setTimeout(r, 700));            // slows down password guessing
      return fail(res, 401, "That email or password is not right.");
    }
    AdminLog.create({ adminEmail: String(req.body.email).toLowerCase(), action: "Signed in", ip: req.headers["x-forwarded-for"]?.split(",")[0] || req.ip }).catch(() => {});
    res.status(200).json({ success: true, token: signAdminToken(String(req.body.email).trim().toLowerCase()), email: String(req.body.email).trim().toLowerCase() });
  } catch (error) {
    console.error("ADMIN LOGIN ERROR 👉", error.message);
    fail(res, 500, "Something went wrong");
  }
};

export const adminMe = (req, res) => res.status(200).json({ success: true, email: req.admin.email });

// ───────────────────────────── users ─────────────────────────────
const planOf = (sub, now = new Date()) => (sub && sub.plan !== "free" && sub.currentPeriodEnd > now ? sub.plan : "free");

export const listUsers = async (req, res) => {
  try {
    const { page: pg, limit } = page(req.query);
    const now = new Date();
    const filter = { ...OWNERS };
    const search = String(req.query.search || "").trim().slice(0, 80);
    if (search) { const rx = new RegExp(esc(search), "i"); filter.$or = [{ name: rx }, { email: rx }, { phone: rx }]; }
    if (req.query.status === "suspended") filter.suspended = true;
    if (req.query.status === "active") filter.lastSeenAt = { $gte: new Date(Date.now() - 30 * 86400000) };
    if (req.query.status === "inactive") filter.$and = [{ $or: [{ lastSeenAt: { $exists: false } }, { lastSeenAt: { $lt: new Date(Date.now() - 30 * 86400000) } }] }];

    const plan = String(req.query.plan || "");
    if (PLAN_ORDER.includes(plan)) {
      const paidIds = await Subscription.find({ plan: plan === "free" ? { $ne: "free" } : plan, currentPeriodEnd: { $gt: now } }).distinct("userId");
      filter._id = plan === "free" ? { $nin: paidIds } : { $in: paidIds };
    }

    const sort = req.query.sort === "seen" ? { lastSeenAt: -1 } : req.query.sort === "name" ? { name: 1 } : { createdAt: -1 };
    const [total, users] = await Promise.all([
      UserRegister.countDocuments(filter),
      UserRegister.find(filter).sort(sort).skip((pg - 1) * limit).limit(limit).select("name email phone createdAt lastSeenAt suspended googleId").lean(),
    ]);
    const ids = users.map((u) => u._id);
    const [subs, counts] = await Promise.all([
      Subscription.find({ userId: { $in: ids } }).select("userId plan cycle currentPeriodEnd").lean(),
      invoice.aggregate([{ $match: { userId: { $in: ids }, isDemo: { $ne: true } } }, { $group: { _id: "$userId", n: { $sum: 1 }, last: { $max: "$createdAt" } } }]),
    ]);
    const subBy = new Map(subs.map((s) => [String(s.userId), s]));
    const cntBy = new Map(counts.map((c) => [String(c._id), c]));

    res.status(200).json({
      success: true, total, page: pg, pages: Math.max(1, Math.ceil(total / limit)),
      users: users.map((u) => {
        const s = subBy.get(String(u._id)), c = cntBy.get(String(u._id));
        return { id: u._id, name: u.name, email: u.email || "", phone: u.phone || "", createdAt: u.createdAt, lastSeenAt: u.lastSeenAt || null, suspended: !!u.suspended, google: !!u.googleId,
          plan: planOf(s, now), cycle: s?.cycle || null, planEnd: planOf(s, now) === "free" ? null : s.currentPeriodEnd, invoices: c?.n || 0, lastInvoiceAt: c?.last || null };
      }),
    });
  } catch (error) {
    console.error("ADMIN USERS ERROR 👉", error.message);
    fail(res, 500, "Could not load users");
  }
};

export const getUser = async (req, res) => {
  try {
    if (!isId(req.params.id)) return fail(res, 400, "Invalid id");
    const user = await UserRegister.findOne({ _id: req.params.id }).select("-password -resetTokenHash -resetExpires -caTokenHash").lean();
    if (!user) return fail(res, 404, "User not found");
    const uid = user._id;
    const [sub, company, team, counts, activity, invoices] = await Promise.all([
      Subscription.findOne({ userId: uid }).lean(),
      companymodel.findOne({ userId: uid }).select("compnayName companyGST companyCity companyMobileNo companyEmail upiId remindersEnabled").lean(),
      UserRegister.find({ ownerId: uid }).select("name email role active lastSeenAt").lean(),
      Promise.all([
        invoice.countDocuments({ userId: uid, isDemo: { $ne: true } }), Customer.countDocuments({ userId: uid, isDemo: { $ne: true } }),
        Item.countDocuments({ userId: uid, isDemo: { $ne: true } }), Expense.countDocuments({ userId: uid }), Purchase.countDocuments({ userId: uid }),
      ]),
      Activity.find({ userId: uid }).sort({ createdAt: -1 }).limit(25).lean(),
      invoice.find({ userId: uid, isDemo: { $ne: true } }).sort({ createdAt: -1 }).limit(6).select("invoiceNumber totalAmount paidAmount date customer.name").lean(),
    ]);
    const now = new Date();
    res.status(200).json({
      success: true,
      user: { ...user, team: undefined },
      plan: planOf(sub, now),
      subscription: sub ? { plan: sub.plan, cycle: sub.cycle, start: sub.currentPeriodStart, end: sub.currentPeriodEnd, active: planOf(sub, now) !== "free", payments: [...(sub.payments || [])].reverse().slice(0, 20).map((p) => ({ ...p, amount: (p.amount || 0) / 100, currency: p.currency || "INR" })) } : null,
      company, team,
      usage: { invoices: counts[0], customers: counts[1], items: counts[2], expenses: counts[3], purchases: counts[4] },
      activity: activity.map((a) => ({ _id: a._id, action: a.action, detail: a.detail, actorName: a.actorName, createdAt: a.createdAt })),
      invoices,
    });
  } catch (error) {
    console.error("ADMIN USER ERROR 👉", error.message);
    fail(res, 500, "Could not load this user");
  }
};

// PUT /admin/users/:id/plan  { plan, cycle?, days?, endDate?, note? }
export const setUserPlan = async (req, res) => {
  try {
    if (!isId(req.params.id)) return fail(res, 400, "Invalid id");
    const user = await UserRegister.findOne({ _id: req.params.id, ...OWNERS }).select("name email");
    if (!user) return fail(res, 404, "User not found");
    const plan = String(req.body.plan || "");
    if (!PLAN_ORDER.includes(plan)) return fail(res, 400, "Choose free, standard or premium");

    const now = new Date();
    let sub = await Subscription.findOne({ userId: user._id });
    if (!sub) sub = new Subscription({ userId: user._id });
    const before = planOf(sub, now);
    const note = String(req.body.note || "").slice(0, 200);

    if (plan === "free") {
      sub.plan = "free"; sub.currentPeriodEnd = now;
    } else {
      const cycle = req.body.cycle === "yearly" ? "yearly" : "monthly";
      let end;
      if (req.body.endDate) {
        end = new Date(req.body.endDate);
        if (Number.isNaN(end.getTime()) || end <= now) return fail(res, 400, "Pick an end date in the future");
      } else if (req.body.days) {
        const days = Math.round(Number(req.body.days));
        if (!(days >= 1 && days <= 3650)) return fail(res, 400, "Days must be between 1 and 3650");
        end = new Date(now.getTime() + days * 86400000);
      } else {
        end = periodEnd(now, cycle);
      }
      sub.plan = plan; sub.cycle = cycle; sub.currentPeriodStart = now; sub.currentPeriodEnd = end;
      sub.payments.push({ plan, cycle, amount: 0, paidAt: now, source: "admin", note: note || `Set by ${req.admin.email}` });
    }
    await sub.save();
    await audit(req, "Changed plan", `${user.email || user.name}: ${before} → ${plan}${plan !== "free" ? ` until ${sub.currentPeriodEnd.toISOString().slice(0, 10)}` : ""}${note ? ` (${note})` : ""}`, user._id);
    res.status(200).json({ success: true, plan, end: plan === "free" ? null : sub.currentPeriodEnd });
  } catch (error) {
    console.error("ADMIN PLAN ERROR 👉", error.message);
    fail(res, 500, "Could not change the plan");
  }
};

// PUT /admin/users/:id/suspend  { suspended, reason? }
export const setUserSuspended = async (req, res) => {
  try {
    if (!isId(req.params.id)) return fail(res, 400, "Invalid id");
    const suspended = req.body.suspended === true;
    const user = await UserRegister.findOneAndUpdate({ _id: req.params.id, ...OWNERS }, { suspended, suspendedReason: suspended ? String(req.body.reason || "").slice(0, 200) : "" }, { new: true }).select("name email suspended");
    if (!user) return fail(res, 404, "User not found");
    await audit(req, suspended ? "Suspended account" : "Reactivated account", `${user.email || user.name}${req.body.reason ? `: ${req.body.reason}` : ""}`, user._id);
    res.status(200).json({ success: true, suspended: user.suspended });
  } catch (error) { fail(res, 500, "Could not update the account"); }
};

// PUT /admin/users/:id/profile  { name?, phone? }
export const updateUserProfile = async (req, res) => {
  try {
    if (!isId(req.params.id)) return fail(res, 400, "Invalid id");
    const set = {};
    if (req.body.name !== undefined) { const n = String(req.body.name).trim(); if (n.length < 2 || n.length > 80) return fail(res, 400, "Name must be 2–80 characters"); set.name = n; }
    if (req.body.phone !== undefined) set.phone = String(req.body.phone).replace(/\D/g, "").slice(0, 15) || undefined;
    const user = await UserRegister.findOneAndUpdate({ _id: req.params.id, ...OWNERS }, set, { new: true }).select("name email phone");
    if (!user) return fail(res, 404, "User not found");
    await audit(req, "Edited profile", `${user.email || user.name}: ${Object.keys(set).join(", ")}`, user._id);
    res.status(200).json({ success: true, user });
  } catch (error) { fail(res, 500, "Could not update the profile"); }
};

// ───────────────────────────── subscriptions & payments ─────────────────────────────
export const listSubscriptions = async (req, res) => {
  try {
    const { page: pg, limit } = page(req.query);
    const now = new Date();
    const soon = new Date(now.getTime() + 7 * 86400000);
    const status = String(req.query.status || "active");
    const filter = { plan: { $ne: "free" } };
    if (PLAN_ORDER.includes(req.query.plan) && req.query.plan !== "free") filter.plan = req.query.plan;
    if (status === "active") filter.currentPeriodEnd = { $gt: now };
    if (status === "expiring") filter.currentPeriodEnd = { $gt: now, $lte: soon };
    if (status === "expired") filter.currentPeriodEnd = { $lte: now };
    const [total, subs] = await Promise.all([
      Subscription.countDocuments(filter),
      Subscription.find(filter).sort({ currentPeriodEnd: status === "expired" ? -1 : 1 }).skip((pg - 1) * limit).limit(limit).lean(),
    ]);
    const users = await UserRegister.find({ _id: { $in: subs.map((s) => s.userId) } }).select("name email phone").lean();
    const by = new Map(users.map((u) => [String(u._id), u]));
    res.status(200).json({
      success: true, total, page: pg, pages: Math.max(1, Math.ceil(total / limit)),
      subscriptions: subs.map((s) => {
        const u = by.get(String(s.userId)); const last = (s.payments || []).slice(-1)[0];
        return { id: s._id, userId: s.userId, name: u?.name || "Deleted user", email: u?.email || "", plan: s.plan, cycle: s.cycle, start: s.currentPeriodStart, end: s.currentPeriodEnd,
          daysLeft: Math.ceil((new Date(s.currentPeriodEnd) - now) / 86400000), active: new Date(s.currentPeriodEnd) > now,
          lastPayment: last ? { amount: (last.amount || 0) / 100, currency: last.currency || "INR", paidAt: last.paidAt, source: last.source || "razorpay" } : null };
      }),
    });
  } catch (error) { console.error("ADMIN SUBS ERROR 👉", error.message); fail(res, 500, "Could not load subscriptions"); }
};

export const listPayments = async (req, res) => {
  try {
    const { page: pg, limit } = page(req.query);
    const match = { "payments.source": { $ne: "admin" }, "payments.amount": { $gt: 0 } };
    if (PLAN_ORDER.includes(req.query.plan)) match["payments.plan"] = req.query.plan;
    if (req.query.from) match["payments.paidAt"] = { ...(match["payments.paidAt"] || {}), $gte: new Date(req.query.from) };
    if (req.query.to) match["payments.paidAt"] = { ...(match["payments.paidAt"] || {}), $lte: new Date(`${req.query.to}T23:59:59.999+05:30`) };
    const base = [{ $unwind: "$payments" }, { $match: match }];
    const [rows, totals] = await Promise.all([
      Subscription.aggregate([...base, { $sort: { "payments.paidAt": -1 } }, { $skip: (pg - 1) * limit }, { $limit: limit },
        { $lookup: { from: "user_registrations", localField: "userId", foreignField: "_id", as: "u" } },
        { $project: { _id: 0, userId: 1, plan: "$payments.plan", cycle: "$payments.cycle", amount: "$payments.amount", currency: { $ifNull: ["$payments.currency", "INR"] }, paidAt: "$payments.paidAt", paymentId: "$payments.paymentId", orderId: "$payments.orderId",
          name: { $arrayElemAt: ["$u.name", 0] }, email: { $arrayElemAt: ["$u.email", 0] } } }]),
      Subscription.aggregate([...base, { $group: { _id: { $ifNull: ["$payments.currency", "INR"] }, total: { $sum: "$payments.amount" }, n: { $sum: 1 } } }]),
    ]);
    // totals are kept per currency so rupees and dollars are never added together
    const by = Object.fromEntries(totals.map((t) => [t._id, t]));
    const total = totals.reduce((s, t) => s + t.n, 0);
    res.status(200).json({ success: true, total, page: pg, pages: Math.max(1, Math.ceil(total / limit)),
      sum: (by.INR?.total || 0) / 100, sumUsd: (by.USD?.total || 0) / 100,
      payments: rows.map((r) => ({ ...r, amount: (r.amount || 0) / 100 })) });
  } catch (error) { console.error("ADMIN PAYMENTS ERROR 👉", error.message); fail(res, 500, "Could not load payments"); }
};

// ───────────────────────────── activity & audit ─────────────────────────────
export const listActivity = async (req, res) => {
  try {
    const { page: pg, limit } = page(req.query, 100);
    const filter = {};
    if (isId(req.query.userId)) filter.userId = new mongoose.Types.ObjectId(req.query.userId);
    const search = String(req.query.search || "").trim().slice(0, 60);
    if (search) { const rx = new RegExp(esc(search), "i"); filter.$or = [{ action: rx }, { detail: rx }, { actorName: rx }]; }
    const [total, rows] = await Promise.all([Activity.countDocuments(filter), Activity.find(filter).sort({ createdAt: -1 }).skip((pg - 1) * limit).limit(limit).lean()]);
    const accounts = await UserRegister.find({ _id: { $in: rows.map((r) => r.userId) } }).select("name email").lean();
    const by = new Map(accounts.map((u) => [String(u._id), u]));
    res.status(200).json({ success: true, total, page: pg, pages: Math.max(1, Math.ceil(total / limit)),
      items: rows.map((r) => ({ _id: r._id, userId: r.userId, account: by.get(String(r.userId))?.name || "Unknown", email: by.get(String(r.userId))?.email || "", actorName: r.actorName, actorRole: r.actorRole, action: r.action, detail: r.detail, createdAt: r.createdAt })) });
  } catch (error) { fail(res, 500, "Could not load activity"); }
};

export const listAudit = async (req, res) => {
  try {
    const { page: pg, limit } = page(req.query, 100);
    const [total, rows] = await Promise.all([AdminLog.countDocuments(), AdminLog.find().sort({ createdAt: -1 }).skip((pg - 1) * limit).limit(limit).lean()]);
    res.status(200).json({ success: true, total, page: pg, pages: Math.max(1, Math.ceil(total / limit)), items: rows });
  } catch (error) { fail(res, 500, "Could not load the audit log"); }
};

// ───────────────────────────── plans & features ─────────────────────────────
const plansPayload = () => ({
  plans: JSON.parse(JSON.stringify(PLANS)), defaults: DEFAULT_PLANS, featureMin: { ...FEATURE_MIN }, defaultFeatureMin: DEFAULT_FEATURE_MIN,
  features: Object.entries(ADVANCED).map(([key, label]) => ({ key, label })), order: PLAN_ORDER,
});

export const getPlanSettings = (req, res) => res.status(200).json({ success: true, ...plansPayload() });

export const savePlanSettings = async (req, res) => {
  try {
    const { value, error } = validatePlanSettings(req.body);
    if (error) return fail(res, 400, error);
    const saved = (await getSetting("plans")) || { plans: {}, featureMin: {} };
    const merged = {
      plans: { ...saved.plans, ...Object.fromEntries(Object.entries(value.plans).map(([k, v]) => [k, { ...(saved.plans?.[k] || {}), ...v }])) },
      featureMin: { ...saved.featureMin, ...value.featureMin },
    };
    await setSetting("plans", merged);
    applyPlanSettings(merged);
    await audit(req, "Changed plans", JSON.stringify({ plans: value.plans, featureMin: value.featureMin }).slice(0, 400));
    res.status(200).json({ success: true, ...plansPayload() });
  } catch (error) { console.error("ADMIN PLANS ERROR 👉", error.message); fail(res, 500, "Could not save the plan settings"); }
};

export const resetPlans = async (req, res) => {
  try {
    await setSetting("plans", null);
    resetPlanSettings();
    await audit(req, "Reset plans to defaults", "");
    res.status(200).json({ success: true, ...plansPayload() });
  } catch (error) { fail(res, 500, "Could not reset the plans"); }
};

// ───────────────────────────── announcement ─────────────────────────────
export const getAnnouncement = async (req, res) => {
  const a = (await getSetting("announcement")) || { active: false, text: "", link: "", linkLabel: "" };
  res.status(200).json({ success: true, announcement: a });
};

export const saveAnnouncement = async (req, res) => {
  try {
    const a = {
      active: req.body.active === true,
      text: String(req.body.text || "").trim().slice(0, 200),
      link: /^(https?:\/\/|\/)/.test(String(req.body.link || "")) ? String(req.body.link).slice(0, 300) : "",
      linkLabel: String(req.body.linkLabel || "").trim().slice(0, 30),
    };
    if (a.active && !a.text) return fail(res, 400, "Write the announcement text first");
    await setSetting("announcement", a);
    await audit(req, a.active ? "Published announcement" : "Turned off announcement", a.text);
    res.status(200).json({ success: true, announcement: a });
  } catch (error) { fail(res, 500, "Could not save the announcement"); }
};

// ───────────────────────────── system health ─────────────────────────────
export const systemStatus = async (req, res) => {
  const state = ["disconnected", "connected", "connecting", "disconnecting"][mongoose.connection.readyState] || "unknown";
  const has = (k) => !!String(process.env[k] || "").trim();
  res.status(200).json({
    success: true,
    services: [
      { key: "db", label: "Database", ok: state === "connected", note: state },
      { key: "mail", label: "Email (SMTP)", ok: mailConfigured(), note: mailConfigured() ? "Configured" : "Not set: no receipts, reminders or summaries by email" },
      { key: "ai", label: "AI (Smart Fill, Ask, Scan)", ok: !!aiProvider(), note: aiProvider() ? `${aiProvider()} · ${aiModel(aiProvider())}` : "No AI key set" },
      { key: "razorpay", label: "Payments (Razorpay)", ok: razorpayConfigured(), note: razorpayConfigured() ? `${razorpayMode()} mode` : "Not configured" },
      { key: "whatsapp", label: "WhatsApp notices", ok: whatsappConfigured(), note: whatsappConfigured() ? "Configured" : "Not set (optional)" },
      { key: "cloudinary", label: "Image storage (Cloudinary)", ok: has("CLOUDARY_CLOUD_NAME") && has("CLOUDARY_API_KEY") && has("CLOUDARY_API_SECRET"), note: has("CLOUDARY_CLOUD_NAME") ? "Configured" : "Not set: logos, signatures, avatars and blog images can't upload" },
      { key: "google", label: "Google sign-in", ok: has("GOOGLE_CLIENT_ID"), note: has("GOOGLE_CLIENT_ID") ? "Configured" : "Not set" },
    ],
    plansEnforced: isEnforced(),
    server: { node: process.version, uptimeHours: Math.round(process.uptime() / 360) / 10, memoryMb: Math.round(process.memoryUsage().rss / 1048576), env: process.env.NODE_ENV || "development" },
  });
};

export const reloadSettings = async (req, res) => { await loadSettings(); res.status(200).json({ success: true }); };

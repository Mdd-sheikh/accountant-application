// The numbers on the admin dashboard: revenue (today / week / month / financial year), how many people are active
// and what they do. Money comes from the payments recorded on each subscription; usage from the activity log,
// the invoices and when each person was last seen.

import { UserRegister } from "../models/User.js";
import Subscription from "../models/subscription.js";
import Activity from "../models/activity.js";
import invoice from "../models/invoice.js";
import companymodel from "../models/company.js";
import { Customer } from "../models/customer.js";
import { Item } from "../models/item.js";
import { Expense } from "../models/expense.js";
import Purchase from "../models/purchase.js";
import { PLANS } from "../utils/plans.js";

const IST = 330 * 60000;                 // India: UTC+5:30, no daylight saving
const DAY = 86400000;
const rupees = (paise) => Math.round((paise || 0)) / 100;
const OWNERS = { ownerId: { $exists: false } };

/** Start of the IST day / week (Monday) / month / financial year (1 April), as real instants. */
export const periods = (now = Date.now()) => {
  const n = new Date(now + IST);
  const y = n.getUTCFullYear(), m = n.getUTCMonth(), d = n.getUTCDate();
  const dow = (n.getUTCDay() + 6) % 7;                         // Monday = 0
  const at = (yy, mm, dd) => new Date(Date.UTC(yy, mm, dd) - IST);
  return {
    now: new Date(now),
    today: at(y, m, d),
    yesterday: at(y, m, d - 1),
    week: at(y, m, d - dow),
    month: at(y, m, 1),
    lastMonth: at(y, m - 1, 1),
    fy: at(m >= 3 ? y : y - 1, 3, 1),
    year: at(y, 0, 1),
  };
};
/** Start of the IST month, `back` months before the current one. */
const monthStart = (back, now = Date.now()) => {
  const n = new Date(now + IST);
  return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() - back, 1) - IST);
};
export const istDay = (t) => new Date(new Date(t).getTime() + IST).toISOString().slice(0, 10);
const istMonth = (t) => istDay(t).slice(0, 7);

/** Every payment actually received (not plans the admin granted for free). */
const loadPayments = async (since) => {
  const rows = await Subscription.aggregate([
    { $unwind: "$payments" },
    { $match: { "payments.paidAt": { $gte: since }, "payments.source": { $ne: "admin" }, "payments.amount": { $gt: 0 }, "payments.currency": { $ne: "USD" } } },
    { $project: { _id: 0, userId: 1, plan: "$payments.plan", cycle: "$payments.cycle", amount: "$payments.amount", paidAt: "$payments.paidAt", paymentId: "$payments.paymentId" } },
  ]);
  return rows;
};

export const revenueSummary = async () => {
  const p = periods();
  const since = new Date(Math.min(p.fy.getTime(), monthStart(11).getTime(), p.now.getTime() - 31 * DAY));
  const fyYear = new Date(p.fy.getTime() + IST).getUTCFullYear();
  const pays = await loadPayments(since);

  const sum = (from, to = p.now) => rupees(pays.filter((x) => x.paidAt >= from && x.paidAt <= to).reduce((s, x) => s + x.amount, 0));
  const count = (from) => pays.filter((x) => x.paidAt >= from).length;

  // last 30 days, one bar per day
  const daily = [];
  for (let i = 29; i >= 0; i--) {
    const key = istDay(p.now.getTime() - i * DAY);
    const rows = pays.filter((x) => istDay(x.paidAt) === key);
    daily.push({ date: key, amount: rupees(rows.reduce((s, x) => s + x.amount, 0)), count: rows.length });
  }
  // last 12 months
  const monthly = [];
  for (let i = 11; i >= 0; i--) {
    const key = istMonth(monthStart(i).getTime());
    const rows = pays.filter((x) => istMonth(x.paidAt) === key);
    monthly.push({ month: key, amount: rupees(rows.reduce((s, x) => s + x.amount, 0)), count: rows.length });
  }
  // this month, split by plan and billing cycle
  const byPlan = {};
  pays.filter((x) => x.paidAt >= p.month).forEach((x) => {
    const k = `${x.plan}:${x.cycle}`;
    byPlan[k] = byPlan[k] || { plan: x.plan, cycle: x.cycle, count: 0, amount: 0 };
    byPlan[k].count += 1; byPlan[k].amount += rupees(x.amount);
  });

  // MRR: what the active paid subscriptions are worth per month
  const active = await Subscription.aggregate([
    { $match: { plan: { $ne: "free" }, currentPeriodEnd: { $gt: p.now } } },
    { $project: { plan: 1, cycle: 1, currency: { $ifNull: [{ $arrayElemAt: ["$payments.currency", -1] }, "INR"] } } },
  ]);
  const mrr = active.reduce((s, a) => {
    const price = a.currency === "USD" ? null : PLANS[a.plan]?.price;       // dollar subscribers are not part of the rupee MRR
    if (!price) return s;
    return s + (a.cycle === "yearly" ? price.yearly / 12 : price.monthly);
  }, 0);

  const allTime = await Subscription.aggregate([
    { $unwind: "$payments" },
    { $match: { "payments.source": { $ne: "admin" }, "payments.amount": { $gt: 0 }, "payments.currency": { $ne: "USD" } } },
    { $group: { _id: null, total: { $sum: "$payments.amount" }, n: { $sum: 1 } } },
  ]);

  // payments from outside India are in US dollars: kept apart, never added to the rupee totals
  const usdRows = await Subscription.aggregate([
    { $unwind: "$payments" },
    { $match: { "payments.source": { $ne: "admin" }, "payments.amount": { $gt: 0 }, "payments.currency": "USD" } },
    { $project: { _id: 0, amount: "$payments.amount", paidAt: "$payments.paidAt" } },
  ]);
  const usd = {
    allTime: usdRows.reduce((s, x) => s + x.amount, 0) / 100,
    month: usdRows.filter((x) => x.paidAt >= p.month).reduce((s, x) => s + x.amount, 0) / 100,
    count: usdRows.length,
  };

  return {
    labels: { fy: `FY ${fyYear}-${String(fyYear + 1).slice(2)}` },
    today: sum(p.today), yesterday: sum(p.yesterday, p.today),
    week: sum(p.week), month: sum(p.month), lastMonth: sum(p.lastMonth, p.month),
    fy: sum(p.fy), allTime: rupees(allTime[0]?.total), allTimeCount: allTime[0]?.n || 0,
    counts: { today: count(p.today), week: count(p.week), month: count(p.month), fy: count(p.fy) },
    mrr: Math.round(mrr), arr: Math.round(mrr * 12), activeSubscribers: active.length,
    daily, monthly, byPlan: Object.values(byPlan), usd,
  };
};

/** Signed-up → set up → used → paid. Shows where people stop. */
const funnel = async () => {
  const total = await UserRegister.countDocuments(OWNERS);
  const [withCompany, withCustomer, withItem, withInvoice, paid] = await Promise.all([
    companymodel.distinct("userId"),
    Customer.distinct("userId", { isDemo: { $ne: true } }),
    Item.distinct("userId", { isDemo: { $ne: true } }),
    invoice.distinct("userId", { isDemo: { $ne: true } }),
    Subscription.distinct("userId", { plan: { $ne: "free" }, currentPeriodEnd: { $gt: new Date() } }),
  ]);
  return [
    { key: "signup", label: "Signed up", count: total },
    { key: "company", label: "Added a company", count: withCompany.length },
    { key: "customer", label: "Added a customer", count: withCustomer.length },
    { key: "item", label: "Added an item", count: withItem.length },
    { key: "invoice", label: "Created an invoice", count: withInvoice.length },
    { key: "paid", label: "On a paid plan", count: paid.length },
  ];
};

const series = (rows, days) => {
  const map = new Map(rows.map((r) => [r._id, r.n]));
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const key = istDay(Date.now() - i * DAY);
    out.push({ date: key, count: map.get(key) || 0 });
  }
  return out;
};

export const usageSummary = async () => {
  const p = periods();
  const d7 = new Date(p.now.getTime() - 7 * DAY), d14 = new Date(p.now.getTime() - 14 * DAY), d30 = new Date(p.now.getTime() - 30 * DAY);
  const dayFmt = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "+05:30" } };

  const [dau, wau, mau, activeSeries, signupsRows, invoiceRows, topActions, topUsers, funnelRows, noInvoice] = await Promise.all([
    UserRegister.countDocuments({ ...OWNERS, lastSeenAt: { $gte: p.today } }),
    UserRegister.countDocuments({ ...OWNERS, lastSeenAt: { $gte: d7 } }),
    UserRegister.countDocuments({ ...OWNERS, lastSeenAt: { $gte: d30 } }),
    // people who did something, per day (from the activity log, so it has history)
    Activity.aggregate([
      { $match: { createdAt: { $gte: d14 } } },
      { $group: { _id: { day: dayFmt, user: "$userId" } } },
      { $group: { _id: "$_id.day", n: { $sum: 1 } } },
    ]),
    UserRegister.aggregate([{ $match: { ...OWNERS, createdAt: { $gte: d30 } } }, { $group: { _id: dayFmt, n: { $sum: 1 } } }]),
    invoice.aggregate([{ $match: { createdAt: { $gte: d30 }, isDemo: { $ne: true } } }, { $group: { _id: dayFmt, n: { $sum: 1 } } }]),
    Activity.aggregate([{ $match: { createdAt: { $gte: d30 } } }, { $group: { _id: "$action", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 12 }]),
    Activity.aggregate([{ $match: { createdAt: { $gte: d30 } } }, { $group: { _id: "$userId", n: { $sum: 1 }, last: { $max: "$createdAt" } } }, { $sort: { n: -1 } }, { $limit: 10 }]),
    funnel(),
    // signed up a week or more ago and never made an invoice
    UserRegister.find({ ...OWNERS, createdAt: { $lte: d7 } }).sort({ createdAt: -1 }).limit(400).select("name email createdAt lastSeenAt").lean(),
  ]);

  const names = await UserRegister.find({ _id: { $in: topUsers.map((u) => u._id) } }).select("name email").lean();
  const nameOf = new Map(names.map((u) => [String(u._id), u]));
  const hasInvoice = new Set((await invoice.distinct("userId", { userId: { $in: noInvoice.map((u) => u._id) }, isDemo: { $ne: true } })).map(String));
  const dormant = noInvoice.filter((u) => !hasInvoice.has(String(u._id))).slice(0, 10);

  const [invToday, inv7, inv30, totals] = await Promise.all([
    invoice.countDocuments({ createdAt: { $gte: p.today }, isDemo: { $ne: true } }),
    invoice.countDocuments({ createdAt: { $gte: d7 }, isDemo: { $ne: true } }),
    invoice.countDocuments({ createdAt: { $gte: d30 }, isDemo: { $ne: true } }),
    Promise.all([invoice.countDocuments({ isDemo: { $ne: true } }), Customer.countDocuments({ isDemo: { $ne: true } }), Item.countDocuments({ isDemo: { $ne: true } }), Expense.countDocuments(), Purchase.countDocuments()]),
  ]);

  return {
    active: { today: dau, week: wau, month: mau },
    invoices: { today: invToday, week: inv7, month: inv30 },
    totals: { invoices: totals[0], customers: totals[1], items: totals[2], expenses: totals[3], purchases: totals[4] },
    activeSeries: series(activeSeries, 14),
    signupSeries: series(signupsRows, 30),
    invoiceSeries: series(invoiceRows, 30),
    topActions: topActions.map((a) => ({ action: a._id, count: a.n })),
    topUsers: topUsers.map((u) => ({ id: u._id, name: nameOf.get(String(u._id))?.name || "Unknown", email: nameOf.get(String(u._id))?.email || "", actions: u.n, last: u.last })),
    funnel: funnelRows,
    dormant: dormant.map((u) => ({ id: u._id, name: u.name, email: u.email, createdAt: u.createdAt, lastSeenAt: u.lastSeenAt })),
  };
};

// GET /admin/overview — everything the first screen needs
export const getOverview = async (req, res) => {
  try {
    const p = periods();
    const d7 = new Date(p.now.getTime() - 7 * DAY), d30 = new Date(p.now.getTime() - 30 * DAY);
    const [revenue, usage, totalUsers, newToday, new7, new30, suspended, paidActive, expiring, recentUsers, recentPays, recentActivity] = await Promise.all([
      revenueSummary(),
      usageSummary(),
      UserRegister.countDocuments(OWNERS),
      UserRegister.countDocuments({ ...OWNERS, createdAt: { $gte: p.today } }),
      UserRegister.countDocuments({ ...OWNERS, createdAt: { $gte: d7 } }),
      UserRegister.countDocuments({ ...OWNERS, createdAt: { $gte: d30 } }),
      UserRegister.countDocuments({ ...OWNERS, suspended: true }),
      Subscription.aggregate([{ $match: { plan: { $ne: "free" }, currentPeriodEnd: { $gt: p.now } } }, { $group: { _id: "$plan", n: { $sum: 1 } } }]),
      Subscription.countDocuments({ plan: { $ne: "free" }, currentPeriodEnd: { $gt: p.now, $lte: new Date(p.now.getTime() + 7 * DAY) } }),
      UserRegister.find(OWNERS).sort({ createdAt: -1 }).limit(8).select("name email createdAt").lean(),
      Subscription.aggregate([{ $unwind: "$payments" }, { $match: { "payments.source": { $ne: "admin" }, "payments.amount": { $gt: 0 } } }, { $sort: { "payments.paidAt": -1 } }, { $limit: 8 },
        { $lookup: { from: "user_registrations", localField: "userId", foreignField: "_id", as: "u" } },
        { $project: { _id: 0, plan: "$payments.plan", cycle: "$payments.cycle", amount: "$payments.amount", currency: { $ifNull: ["$payments.currency", "INR"] }, paidAt: "$payments.paidAt", name: { $arrayElemAt: ["$u.name", 0] }, email: { $arrayElemAt: ["$u.email", 0] } } }]),
      Activity.find().sort({ createdAt: -1 }).limit(10).lean(),
    ]);
    const paidBy = Object.fromEntries(paidActive.map((x) => [x._id, x.n]));
    const accountNames = await UserRegister.find({ _id: { $in: recentActivity.map((a) => a.userId) } }).select("name email").lean();
    const nm = new Map(accountNames.map((u) => [String(u._id), u]));

    res.status(200).json({
      success: true,
      users: { total: totalUsers, today: newToday, week: new7, month: new30, suspended, paid: { standard: paidBy.standard || 0, premium: paidBy.premium || 0 }, expiringSoon: expiring },
      revenue, usage,
      recentUsers,
      recentPayments: recentPays.map((x) => ({ ...x, amount: rupees(x.amount) })),
      recentActivity: recentActivity.map((a) => ({ _id: a._id, action: a.action, detail: a.detail, actorName: a.actorName, account: nm.get(String(a.userId))?.name || "", createdAt: a.createdAt })),
    });
  } catch (error) {
    console.error("ADMIN OVERVIEW ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Could not load the overview" });
  }
};

export const getRevenue = async (req, res) => {
  try { res.status(200).json({ success: true, revenue: await revenueSummary() }); }
  catch (error) { console.error("ADMIN REVENUE ERROR 👉", error.message); res.status(500).json({ success: false, message: "Could not load revenue" }); }
};

export const getUsage = async (req, res) => {
  try { res.status(200).json({ success: true, usage: await usageSummary() }); }
  catch (error) { console.error("ADMIN USAGE ERROR 👉", error.message); res.status(500).json({ success: false, message: "Could not load usage" }); }
};

// Plans, limits and quota checks. This file is the single place to change prices and limits.

import Subscription from "../models/subscription.js";
import invoice from "../models/invoice.js";
import { UserRegister } from "../models/User.js";
import { razorpayConfigured } from "./razorpay.js";

// ───────────────────────── edit prices and limits here ─────────────────────────
// price: rupees, charged once per billing period (the yearly price is what is charged for 12 months)
// priceUsd: the same in US dollars, for customers outside India (paid by card through Razorpay International)
// invoiceLimit: null = unlimited.  invoicePeriod: "lifetime" counts every invoice ever,
//               "month" counts invoices in the current monthly window of a paid plan.
export const PLANS = {
  free: {
    key: "free", name: "Free",
    price: { monthly: 0, yearly: 0 },
    priceUsd: { monthly: 0, yearly: 0 },
    invoiceLimit: 10, invoicePeriod: "lifetime",
    teamMembers: 0, recurring: false, ai: false, voice: false, advanced: false,
  },
  standard: {
    key: "standard", name: "Standard",
    price: { monthly: 75, yearly: 750 },
    priceUsd: { monthly: 2, yearly: 20 },
    invoiceLimit: 100, invoicePeriod: "month",
    teamMembers: 2, recurring: true, ai: true, voice: false, advanced: false,
  },
  premium: {
    key: "premium", name: "Premium",
    price: { monthly: 150, yearly: 1500 },
    priceUsd: { monthly: 4, yearly: 40 },
    invoiceLimit: null, invoicePeriod: "month",
    teamMembers: 10, recurring: true, ai: true, voice: true, advanced: true,
  },
};

export const PLAN_ORDER = ["free", "standard", "premium"];

// Customers in India pay in rupees (UPI, cards, net banking). Everyone else pays in US dollars by card.
export const CURRENCIES = ["INR", "USD"];

/** Price of a plan for one billing period, in whole rupees or whole dollars. */
export const priceFor = (planKey, cycle, currency = "INR") =>
  currency === "USD" ? PLANS[planKey].priceUsd[cycle] : PLANS[planKey].price[cycle];

/** Two-letter country code of the visitor, when the hosting network tells us (null when unknown). */
export const countryOf = (req) => {
  const c = String(req.headers["cf-ipcountry"] || req.headers["x-vercel-ip-country"] || req.headers["x-country-code"] || "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(c) && c !== "XX" && c !== "T1" ? c : null;
};

/**
 * Which currency a checkout uses. A visitor we can place outside India always pays in dollars (so the lower
 * rupee price is not used from abroad). When the country is unknown the visitor's own choice is used.
 */
export const resolveCurrency = (req, wanted) => {
  const c = countryOf(req);
  if (c && c !== "IN") return "USD";
  return wanted === "USD" ? "USD" : "INR";
};

// Tools that are locked on lower plans. FEATURE_MIN is the cheapest plan that includes each one; change it here.
export const ADVANCED = {
  ask: "Ask your books",
  digest: "The daily summary",
  accountant: "Accountant access",
  bank: "Bank statement import",
  gst: "GST filing",
  scan: "Scan a bill",
  reminders: "Automatic payment reminders",
  insights: "Insights",
  team: "Team access",
  activity: "The activity log",
  design: "Invoice design",
};
export const FEATURE_MIN = {
  ask: "premium", digest: "premium", accountant: "premium", bank: "premium", scan: "premium", reminders: "premium",
  gst: "standard", insights: "standard", team: "standard", activity: "standard", design: "standard",
};
const planRank = (k) => PLAN_ORDER.indexOf(k);
const planIncludes = (planKey, feature) => planRank(planKey) >= planRank(FEATURE_MIN[feature] || "premium");
export const CYCLES = ["monthly", "yearly"];

/**
 * Limits only apply when billing is switched on:
 *   PLAN_ENFORCEMENT=on   always enforce (good for testing)
 *   PLAN_ENFORCEMENT=off  never enforce
 *   unset                 enforce only once Razorpay keys are configured,
 *                         so nobody gets locked out before they can pay
 */
export const isEnforced = () => {
  const v = String(process.env.PLAN_ENFORCEMENT || "").toLowerCase();
  if (v === "on") return true;
  if (v === "off") return false;
  return razorpayConfigured();
};

/** Locks on the advanced tools follow the plan. Only PLAN_ENFORCEMENT=off lifts them. */
export const locksOn = () => String(process.env.PLAN_ENFORCEMENT || "").toLowerCase() !== "off";

export class PlanError extends Error {
  constructor(code, message, data = {}) {
    super(message);
    this.status = 402;                // "payment required"
    this.code = code;                 // PLAN_LIMIT | PLAN_FEATURE
    this.data = data;
  }
}

// ───────────────────────── date helpers ─────────────────────────
export const addMonths = (d, n) => {
  const x = new Date(d);
  const day = x.getDate();
  x.setDate(1);
  x.setMonth(x.getMonth() + n);
  const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  x.setDate(Math.min(day, last));
  return x;
};

export const periodEnd = (from, cycle) => addMonths(from, cycle === "yearly" ? 12 : 1);

/** Start of the monthly quota window that contains `now`, counted from the plan's start date. */
export const windowStart = (anchor, now = new Date()) => {
  let i = 0;
  while (i < 600 && addMonths(anchor, i + 1) <= now) i++;
  return addMonths(anchor, i);
};

// ───────────────────────── state ─────────────────────────
/** Everything about an account's plan and usage. */
export const getPlanState = async (userId, now = new Date()) => {
  const sub = await Subscription.findOne({ userId });
  const paidActive = !!(sub && sub.plan !== "free" && sub.currentPeriodEnd > now);
  const planKey = paidActive ? sub.plan : "free";
  const plan = PLANS[planKey];

  let since = null;
  let resetsOn = null;
  if (plan.invoicePeriod === "month" && paidActive) {
    since = windowStart(sub.currentPeriodStart, now);
    resetsOn = addMonths(since, 1);
  }

  const filter = { userId, status: { $ne: "cancelled" }, isDemo: { $ne: true } };
  if (since) filter.createdAt = { $gte: since };
  const [used, members] = await Promise.all([
    invoice.countDocuments(filter),
    UserRegister.countDocuments({ ownerId: userId }),
  ]);

  const enforced = isEnforced();
  const locks = locksOn();
  const limit = plan.invoiceLimit;
  const blocked = enforced && limit !== null && used >= limit;
  const next = PLAN_ORDER[PLAN_ORDER.indexOf(planKey) + 1] || null;

  return {
    enforced,
    locks,
    plan: planKey,
    planName: plan.name,
    cycle: paidActive ? sub.cycle : null,
    active: paidActive,
    expired: !!(sub && sub.plan !== "free" && !paidActive),     // had a paid plan that ran out
    periodStart: paidActive ? sub.currentPeriodStart : null,     // when this plan started
    periodEnd: paidActive ? sub.currentPeriodEnd : null,         // expiry date
    endedOn: sub && sub.plan !== "free" && !paidActive ? sub.currentPeriodEnd : null,
    endedPlan: sub && sub.plan !== "free" && !paidActive ? sub.plan : null,       // the plan that ran out
    daysLeft: paidActive ? Math.max(0, Math.ceil((sub.currentPeriodEnd - now) / 86400000)) : null,
    lastPayment: sub?.payments?.length
      ? { paidAt: sub.payments[sub.payments.length - 1].paidAt, amount: sub.payments[sub.payments.length - 1].amount / 100, currency: sub.payments[sub.payments.length - 1].currency || "INR", plan: sub.payments[sub.payments.length - 1].plan, cycle: sub.payments[sub.payments.length - 1].cycle }
      : null,
    invoices: {
      used,
      limit,
      remaining: limit === null ? null : Math.max(0, limit - used),
      period: plan.invoicePeriod,
      resetsOn,
      blocked,
      nearLimit: limit !== null && used >= Math.ceil(limit * 0.8),
    },
    team: { used: members, limit: plan.teamMembers },
    features: { recurring: plan.recurring, ai: plan.ai, voice: plan.voice, ...Object.fromEntries(Object.keys(ADVANCED).map((k) => [k, planIncludes(planKey, k)])) },
    suggested: next,
  };
};

// ───────────────────────── guards (throw PlanError) ─────────────────────────
export const assertCanCreateInvoice = async (userId) => {
  const s = await getPlanState(userId);
  if (!s.invoices.blocked) return s;

  const where = s.invoices.period === "lifetime" ? "" : " this month";
  throw new PlanError(
    "PLAN_LIMIT",
    `You have used all ${s.invoices.limit} invoices on the ${s.planName} plan${where}. Upgrade to keep creating invoices.`,
    { plan: s.plan, used: s.invoices.used, limit: s.invoices.limit, resetsOn: s.invoices.resetsOn, upgradeTo: s.suggested },
  );
};

export const assertFeature = async (userId, feature) => {
  const s = await getPlanState(userId);
  if (ADVANCED[feature] ? (!s.locks || s.features[feature]) : (!s.enforced || s.features[feature])) return s;
  if (ADVANCED[feature]) {
    const need = FEATURE_MIN[feature] || "premium";
    const label = need === "premium" ? "a Premium feature" : "available on the Standard and Premium plans";
    throw new PlanError("PLAN_FEATURE", `${ADVANCED[feature]} is ${label}. Upgrade to unlock it.`, { plan: s.plan, feature, upgradeTo: need });
  }
  throw new PlanError(
    "PLAN_FEATURE",
    feature === "recurring"
      ? "Recurring invoices are available on the Standard and Premium plans."
      : feature === "voice"
        ? "Creating an invoice by speaking is available on the Premium plan."
      : feature === "ai"
        ? "Creating an invoice from a message or a photo is available on the Standard and Premium plans."
        : "This feature is not included in your plan.",
    { plan: s.plan, feature, upgradeTo: s.suggested },
  );
};

export const assertCanAddMember = async (userId) => {
  const s = await getPlanState(userId);
  if (!s.enforced || s.team.used < s.team.limit) return s;
  throw new PlanError(
    "PLAN_FEATURE",
    s.team.limit === 0
      ? "Team members are available on the Standard and Premium plans."
      : `Your ${s.planName} plan includes ${s.team.limit} team member${s.team.limit === 1 ? "" : "s"}. Upgrade to add more.`,
    { plan: s.plan, feature: "team", upgradeTo: s.suggested },
  );
};

/** Send a PlanError as the API response (shape the app understands). */
export const sendPlanError = (res, err) =>
  res.status(402).json({ success: false, code: err.code, message: err.message, ...err.data });

/** For background jobs: may this account use an advanced tool? (true while billing is not enforced) */
export const hasAdvanced = async (userId, feature) => {
  const s = await getPlanState(userId);
  return !s.locks || !!s.features[feature];
};


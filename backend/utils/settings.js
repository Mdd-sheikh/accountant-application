// Settings the super admin can change without a deploy. Plan prices, limits and which plan unlocks which tool
// are applied on top of the defaults written in utils/plans.js, and loaded again every minute so every server
// instance picks a change up.

import { Setting } from "../models/Setting.js";
import { PLANS, PLAN_ORDER, FEATURE_MIN, ADVANCED } from "./plans.js";

// the values written in plans.js, before any admin change (used by "Reset to defaults")
export const DEFAULT_PLANS = JSON.parse(JSON.stringify(PLANS));
export const DEFAULT_FEATURE_MIN = { ...FEATURE_MIN };

const whole = (v, min, max) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

/** Checks an admin's plan changes and returns only what is safe to apply, or an error message. */
export const validatePlanSettings = (input = {}) => {
  const out = { plans: {}, featureMin: {} };

  for (const key of ["free", "standard", "premium"]) {
    const p = input.plans?.[key];
    if (!p) continue;
    const clean = {};
    if (p.price) {
      const monthly = whole(p.price.monthly, 0, 1_000_000);
      const yearly = whole(p.price.yearly, 0, 10_000_000);
      if (monthly === null || yearly === null) return { error: `The ${key} price must be a whole number of rupees.` };
      if (key === "free" && (monthly || yearly)) return { error: "The Free plan must stay free." };
      clean.price = { monthly, yearly };
    }
    if (p.priceUsd) {
      const monthly = whole(p.priceUsd.monthly, 0, 100_000);
      const yearly = whole(p.priceUsd.yearly, 0, 1_000_000);
      if (monthly === null || yearly === null) return { error: `The ${key} US$ price must be a whole number of dollars.` };
      if (key === "free" && (monthly || yearly)) return { error: "The Free plan must stay free." };
      if (key !== "free" && (monthly < 1 || yearly < 1)) return { error: `The ${key} US$ price must be at least $1.` };
      clean.priceUsd = { monthly, yearly };
    }
    if ("invoiceLimit" in p) {
      if (p.invoiceLimit === null || p.invoiceLimit === "" || p.invoiceLimit === "unlimited") clean.invoiceLimit = null;
      else {
        const n = whole(p.invoiceLimit, 1, 1_000_000);
        if (n === null) return { error: `The ${key} invoice limit must be a number, or unlimited.` };
        clean.invoiceLimit = n;
      }
    }
    if ("teamMembers" in p) {
      const n = whole(p.teamMembers, 0, 1000);
      if (n === null) return { error: `The ${key} team size must be a number from 0 to 1000.` };
      clean.teamMembers = n;
    }
    for (const f of ["recurring", "ai", "voice"]) if (f in p) clean[f] = !!p[f];
    out.plans[key] = clean;
  }

  for (const [feature, plan] of Object.entries(input.featureMin || {})) {
    if (!ADVANCED[feature]) return { error: `Unknown tool: ${feature}` };
    if (!PLAN_ORDER.includes(plan)) return { error: `Pick free, standard or premium for ${ADVANCED[feature]}.` };
    out.featureMin[feature] = plan;
  }
  return { value: out };
};

/** Writes the admin's changes onto the live plan table (the same objects the rest of the server reads). */
export const applyPlanSettings = (value = {}) => {
  for (const [key, p] of Object.entries(value.plans || {})) {
    if (!PLANS[key]) continue;
    if (p.price) PLANS[key].price = { monthly: p.price.monthly, yearly: p.price.yearly };
    if (p.priceUsd) PLANS[key].priceUsd = { monthly: p.priceUsd.monthly, yearly: p.priceUsd.yearly };
    if ("invoiceLimit" in p) PLANS[key].invoiceLimit = p.invoiceLimit;
    if ("teamMembers" in p) PLANS[key].teamMembers = p.teamMembers;
    for (const f of ["recurring", "ai", "voice"]) if (f in p) PLANS[key][f] = p[f];
  }
  // "advanced" simply means Premium-level tools; keep it in step with the plan that has them
  for (const [feature, plan] of Object.entries(value.featureMin || {})) if (FEATURE_MIN[feature] !== undefined) FEATURE_MIN[feature] = plan;
};

export const resetPlanSettings = () => {
  for (const key of Object.keys(DEFAULT_PLANS)) PLANS[key] = JSON.parse(JSON.stringify(DEFAULT_PLANS[key]));
  Object.assign(FEATURE_MIN, DEFAULT_FEATURE_MIN);
};

export const getSetting = async (key, fallback = null) => {
  const s = await Setting.findOne({ key }).lean();
  return s ? s.value : fallback;
};
export const setSetting = async (key, value) => Setting.findOneAndUpdate({ key }, { value }, { upsert: true, new: true });

/** Loads what the admin saved. Called once the database is up, then every minute. */
export const loadSettings = async () => {
  try {
    const saved = await getSetting("plans");
    resetPlanSettings();
    if (saved) applyPlanSettings(saved);
  } catch (err) {
    console.error("SETTINGS LOAD ERROR 👉", err.message);
  }
};

export const startSettingsRefresh = () => {
  loadSettings();
  setInterval(loadSettings, 60_000).unref();
};

// Lets any part of the app (including the axios interceptor) ask for the upgrade popup.

const listeners = new Set();

export const onUpgrade = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const emitUpgrade = (data) => listeners.forEach((fn) => fn(data));

/** The server answers 402 + a PLAN_* code when a plan limit or feature is hit. */
export const isPlanError = (err) =>
  err?.response?.status === 402 && String(err.response.data?.code || "").startsWith("PLAN_");

export const PLAN_ORDER = ["free", "standard", "premium"];

// Shown until the server answers (and for older servers). Keep in step with backend/utils/plans.js.
export const FALLBACK_PLANS = [
  { key: "free", name: "Free", price: { monthly: 0, yearly: 0 }, priceUsd: { monthly: 0, yearly: 0 }, invoiceLimit: 10, invoicePeriod: "lifetime", teamMembers: 0, recurring: false, ai: false, voice: false, advanced: false },
  { key: "standard", name: "Standard", price: { monthly: 75, yearly: 750 }, priceUsd: { monthly: 2, yearly: 20 }, invoiceLimit: 100, invoicePeriod: "month", teamMembers: 2, recurring: true, ai: true, voice: false, advanced: false },
  { key: "premium", name: "Premium", price: { monthly: 150, yearly: 1500 }, priceUsd: { monthly: 4, yearly: 40 }, invoiceLimit: null, invoicePeriod: "month", teamMembers: 10, recurring: true, ai: true, voice: true, advanced: true },
].filter(Boolean);

/** What paying yearly saves compared with 12 monthly payments, for one plan (0 when it saves nothing). */
export const yearlySavingFor = (p) => Math.max(0, (p?.price?.monthly || 0) * 12 - (p?.price?.yearly || 0));

/** The best yearly saving across the paid plans, as { amount, pct }, so the "Yearly" label only claims what is true. */
export const bestYearlySaving = (plans = []) => {
  let best = { amount: 0, pct: 0 };
  plans.forEach((p) => {
    const amount = yearlySavingFor(p);
    const pct = p?.price?.monthly ? Math.round((amount / (p.price.monthly * 12)) * 100) : 0;
    if (pct > best.pct) best = { amount, pct };
  });
  return best;
};

/** Plain-English feature lines for a plan card (shared by the app, the upgrade popup and the website). */
export const planFeatures = (p) => {
  const invoices = p.invoiceLimit === null ? "Unlimited invoices" : `${p.invoiceLimit} invoices ${p.invoicePeriod === "month" ? "every month" : "in total"}`;
  const team = p.teamMembers > 0 ? `${p.teamMembers} team members with roles` : "Just you (no team members)";

  if (p.key === "premium") return [
    invoices,
    team,
    "Everything in Standard",
    "Ask your books: type or speak a question",
    "Create invoices by speaking (English / Hindi)",
    "Daily summary on WhatsApp or email",
    "Bank statement import with auto-matching",
    "Scan a bill into expenses",
    "Automatic payment reminders",
    "Accountant access link (read-only)",
  ];
  if (p.key === "standard") return [
    invoices,
    team,
    "Recurring invoices",
    "Invoice from a message or photo (AI)",
    "GST filing helper (GSTR-1 & GSTR-3B figures)",
    "Insights: cash-flow forecast & late-payer scores",
    "Activity log: who changed what",
    "Invoice design & your brand colour",
    "Everything in Free",
  ];
  return [
    invoices,
    team,
    "GST invoices, quotations, challans, credit notes & returns",
    "PDF, WhatsApp & email sharing",
    "Customers, items & stock",
    "One-tap follow-ups, repeat last invoice & demo mode",
  ];
};

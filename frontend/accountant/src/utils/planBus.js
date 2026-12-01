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
  { key: "free", name: "Free", price: { monthly: 0, yearly: 0 }, invoiceLimit: 10, invoicePeriod: "lifetime", teamMembers: 0, recurring: false, ai: false, voice: false },
  { key: "standard", name: "Standard", price: { monthly: 5, yearly: 50 }, invoiceLimit: 100, invoicePeriod: "month", teamMembers: 2, recurring: true, ai: true, voice: false },
  { key: "premium", name: "Premium", price: { monthly: 10, yearly: 100 }, invoiceLimit: null, invoicePeriod: "month", teamMembers: 10, recurring: true, ai: true, voice: true },
].filter(Boolean);

/** Plain-English feature lines for a plan card. */
export const planFeatures = (p) => [
  p.invoiceLimit === null ? "Unlimited invoices" : `${p.invoiceLimit} invoices ${p.invoicePeriod === "month" ? "every month" : "in total"}`,
  p.teamMembers > 0 ? `${p.teamMembers} team members with roles` : "Just you (no team members)",
  p.recurring ? "Recurring invoices" : "One-off invoices",
  p.ai ? "Invoice from a message or photo (AI)" : "Cash-flow forecast & payment scores",
  p.voice ? "Create invoices by speaking (voice)" : null,
  "Quotations, challans, credit notes & returns",
  "PDF, WhatsApp & email sharing",
].filter(Boolean);

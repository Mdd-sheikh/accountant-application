// Pure helpers for the partner (referral) programme: settings rules, commission maths, self-referral checks,
// codes, masking and encryption of bank details. No database in here, so every rule can be tested alone.
//
// Money is always whole paise (INR) in the database, like the rest of the billing code.

import crypto from "crypto";

// ───────── programme settings (the super admin can change them) ─────────
export const PROGRAM_DEFAULTS = {
  enabled: true,
  commissionPercent: 20,   // % of what the customer really paid for their FIRST plan payment
  holdDays: 7,             // days a commission waits before it can be withdrawn (covers refunds)
  minPayout: 500,          // rupees: the smallest payout a partner can ask for
  tdsPercent: 0,           // % held back as tax at payout. Ask your CA before setting it (Section 194H is usually 5%).
};

const whole = (v, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) && Number.isInteger(n) && n >= min && n <= max ? n : null;
};
const decimal = (v, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null;
};

/** Checks the admin's form. Returns { value } with every field, or { error }. */
export const validateProgram = (b = {}) => {
  const commissionPercent = decimal(b.commissionPercent, 1, 50);
  if (commissionPercent === null) return { error: "Commission must be between 1% and 50%." };
  const holdDays = whole(b.holdDays, 0, 60);
  if (holdDays === null) return { error: "Hold days must be a whole number from 0 to 60." };
  const minPayout = whole(b.minPayout, 100, 100000);
  if (minPayout === null) return { error: "Minimum payout must be a whole number of rupees from 100 to 1,00,000." };
  const tdsPercent = decimal(b.tdsPercent, 0, 30);
  if (tdsPercent === null) return { error: "Tax held back (TDS) must be between 0% and 30%." };
  return { value: { enabled: b.enabled !== false, commissionPercent, holdDays, minPayout, tdsPercent } };
};

/** What was saved, topped up with the defaults (and ignoring anything that no longer passes the rules). */
export const normalizeProgram = (saved) => {
  const r = validateProgram({ ...PROGRAM_DEFAULTS, ...(saved || {}) });
  return r.value || { ...PROGRAM_DEFAULTS };
};

// ───────── money ─────────
/** Commission in paise: the share of what was paid, rounded DOWN so the company never pays a fraction too much. */
export const commissionAmount = (paidPaise, percent) => {
  const base = Math.round(Number(paidPaise));
  const pct = Number(percent);
  if (!Number.isFinite(base) || base <= 0 || !Number.isFinite(pct) || pct <= 0) return 0;
  return Math.floor((base * pct) / 100);
};

/** Tax held back and what the partner actually receives, in paise. */
export const payoutMath = (grossPaise, tdsPercent) => {
  const gross = Math.round(Number(grossPaise)) || 0;
  const tds = Math.round((gross * (Number(tdsPercent) || 0)) / 100);
  return { gross, tds, net: gross - tds };
};

/** When a commission earned now can be withdrawn. */
export const availableOn = (from, holdDays) => new Date(new Date(from).getTime() + Number(holdDays || 0) * 86400000);

/** Splits commissions into "still on hold" and "ready to withdraw" (status pending only). */
export const balances = (commissions, now = new Date()) => {
  const out = { hold: 0, ready: 0, requested: 0, paid: 0, reversed: 0 };
  for (const c of commissions) {
    if (c.status === "pending") out[new Date(c.availableOn) <= now ? "ready" : "hold"] += c.amount;
    else if (c.status === "in_payout") out.requested += c.amount;
    else if (c.status === "paid") out.paid += c.amount;
    else if (c.status === "reversed") out.reversed += c.amount;
  }
  return out;
};

// ───────── who may earn ─────────
export const normPhone = (p) => String(p || "").replace(/\D/g, "").slice(-10);
export const normEmail = (e) => String(e || "").trim().toLowerCase();

/** A partner may not earn from their own account (same email or same mobile number). */
export const isSelfReferral = (partner, person) => {
  const pe = normEmail(partner?.email), ue = normEmail(person?.email);
  if (pe && ue && pe === ue) return true;
  const pp = normPhone(partner?.phone), up = normPhone(person?.phone);
  return pp.length === 10 && up.length === 10 && pp === up;
};

// ───────── referral codes ─────────
export const cleanCode = (v) => String(v || "").trim().toUpperCase();
export const validCode = (v) => /^[A-Z0-9]{4,16}$/.test(cleanCode(v));

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";     // no 0/O or 1/I: easy to read out on a call
/** e.g. "Rahul Shah" -> "RAHU7K3F". The caller checks it is not taken yet. */
export const makeCode = (name, bytes = crypto.randomBytes(4)) => {
  const letters = String(name || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4).padEnd(4, "B");
  let tail = "";
  for (const b of bytes) tail += ALPHABET[b % ALPHABET.length];
  return letters + tail;
};

// ───────── what a partner may see about a customer ─────────
/** "Rahul Shah" -> "Ra••• Sh•••". Partners never see a customer's email, phone or full name. */
export const maskName = (name) => String(name || "Customer").trim().split(/\s+/).slice(0, 2).map((w) => `${w.slice(0, 2)}•••`).join(" ");

// ───────── bank details ─────────
const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const UPI = /^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z0-9.\-]{2,32}$/;

/** Checks what the partner typed. Bank account (with IFSC) or UPI id, and always a PAN. */
export const validateBank = (b = {}) => {
  const holder = String(b.holder || "").trim().replace(/\s+/g, " ");
  const account = String(b.account || "").replace(/\s+/g, "");
  const ifsc = String(b.ifsc || "").trim().toUpperCase();
  const upi = String(b.upi || "").trim();
  const pan = String(b.pan || "").trim().toUpperCase();

  if (holder.length < 2 || holder.length > 80) return { error: "Enter the name exactly as it is on the bank account." };
  if (!PAN.test(pan)) return { error: "Enter a valid PAN, like ABCDE1234F. It is needed for tax on commission." };
  const hasBank = account || ifsc;
  if (!hasBank && !upi) return { error: "Enter a bank account with its IFSC code, or a UPI id." };
  if (hasBank) {
    if (!/^\d{9,18}$/.test(account)) return { error: "The account number must be 9 to 18 digits." };
    if (!IFSC.test(ifsc)) return { error: "Enter a valid IFSC code, like HDFC0001234." };
  }
  if (upi && !UPI.test(upi)) return { error: "That UPI id does not look right. It looks like name@bank." };
  return { value: { holder, account, ifsc, upi, pan } };
};

/** Safe-to-show summary, e.g. "A/c ••••6789 · HDFC0001234". */
export const bankHint = (b) => {
  const parts = [];
  if (b.account) parts.push(`A/c ••••${b.account.slice(-4)}${b.ifsc ? ` · ${b.ifsc}` : ""}`);
  if (b.upi) parts.push(`UPI ${b.upi.replace(/^(.{2}).*(@.*)$/, "$1•••$2")}`);
  return parts.join(" · ");
};
export const panHint = (pan) => (pan ? `${pan.slice(0, 2)}••••••${pan.slice(-2)}` : "");

// ───────── encryption of bank details at rest (AES-256-GCM) ─────────
const key = () => {
  const secret = process.env.PARTNER_DATA_KEY || process.env.JWT_SECRET;
  if (!secret) throw new Error("PARTNER_DATA_KEY or JWT_SECRET must be set to store bank details");
  return crypto.createHash("sha256").update(`bookwise-partner:${secret}`).digest();
};

export const seal = (obj) => {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(JSON.stringify(obj), "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64")).join(".");
};

export const open = (text) => {
  try {
    const [iv, tag, enc] = String(text || "").split(".").map((s) => Buffer.from(s, "base64"));
    const d = crypto.createDecipheriv("aes-256-gcm", key(), iv);
    d.setAuthTag(tag);
    return JSON.parse(Buffer.concat([d.update(enc), d.final()]).toString("utf8"));
  } catch {
    return null;
  }
};

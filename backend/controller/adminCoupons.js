// Super-admin: list, add, change and delete discount coupons. Every change goes to the audit log.

import mongoose from "mongoose";
import { Coupon } from "../models/coupon.js";
import { AdminLog } from "../models/AdminLog.js";
import { normalizeCode } from "../utils/coupons.js";

const fail = (res, status, message) => res.status(status).json({ success: false, message });
const audit = (req, action, detail) =>
  AdminLog.create({ adminEmail: req.admin?.email, action, detail, ip: req.headers["x-forwarded-for"]?.split(",")[0] || req.ip }).catch(() => {});

const optInt = (v, min, max) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : NaN;
};
const optDate = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? NaN : d;
};

/** Checks the form and returns clean fields, or { error }. */
const clean = (b) => {
  const code = normalizeCode(b.code);
  if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return { error: "The code must be 3 to 20 letters or numbers (no spaces)." };
  if (!["percent", "flat"].includes(b.type)) return { error: "Choose percentage or flat amount." };

  const value = Math.round(Number(b.value));
  if (!Number.isFinite(value) || value < 1) return { error: "Enter a discount of at least 1." };
  if (b.type === "percent" && value > 100) return { error: "A percentage discount cannot be more than 100." };

  const maxDiscount = b.type === "percent" ? optInt(b.maxDiscount, 1, 10_000_000) : null;
  const valueUsd = b.type === "flat" ? optInt(b.valueUsd, 1, 100_000) : null;
  const maxUses = optInt(b.maxUses, 1, 10_000_000);
  const perUserLimit = optInt(b.perUserLimit ?? 1, 0, 1000);
  const validFrom = optDate(b.validFrom);
  const validUntil = optDate(b.validUntil);
  if ([maxDiscount, maxUses, perUserLimit, valueUsd].some(Number.isNaN)) return { error: "Limits must be whole numbers." };
  if ([validFrom, validUntil].some((d) => typeof d === "number")) return { error: "Check the start and end dates." };
  if (validFrom && validUntil && validUntil < validFrom) return { error: "The end date is before the start date." };

  const plans = (Array.isArray(b.plans) ? b.plans : []).filter((p) => ["standard", "premium"].includes(p));
  const cycles = (Array.isArray(b.cycles) ? b.cycles : []).filter((c) => ["monthly", "yearly"].includes(c));

  return {
    value: {
      code, type: b.type, value, valueUsd, maxDiscount, maxUses, perUserLimit: perUserLimit ?? 1, validFrom, validUntil, plans, cycles,
      description: String(b.description || "").trim().slice(0, 200),
      active: b.active !== false,
    },
  };
};

const dupMessage = (code) => `A coupon with the code ${code} already exists.`;

export const listCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, coupons });
  } catch (error) { console.error("ADMIN COUPONS ERROR 👉", error.message); fail(res, 500, "Could not load the coupons"); }
};

export const createCoupon = async (req, res) => {
  try {
    const { value, error } = clean(req.body);
    if (error) return fail(res, 400, error);
    if (await Coupon.exists({ code: value.code })) return fail(res, 409, dupMessage(value.code));
    const coupon = await Coupon.create(value);
    await audit(req, "Added coupon", `${coupon.code}: ${coupon.type === "percent" ? `${coupon.value}%` : `₹${coupon.value}`} off`);
    res.status(201).json({ success: true, coupon });
  } catch (error) {
    if (error.code === 11000) return fail(res, 409, dupMessage(normalizeCode(req.body.code)));
    console.error("ADMIN COUPON CREATE ERROR 👉", error.message); fail(res, 500, "Could not add the coupon");
  }
};

export const updateCoupon = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid coupon");
    const { value, error } = clean(req.body);
    if (error) return fail(res, 400, error);
    if (await Coupon.exists({ code: value.code, _id: { $ne: req.params.id } })) return fail(res, 409, dupMessage(value.code));
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, { $set: value }, { new: true });
    if (!coupon) return fail(res, 404, "Coupon not found");
    await audit(req, "Changed coupon", `${coupon.code}: ${coupon.type === "percent" ? `${coupon.value}%` : `₹${coupon.value}`} off${coupon.active ? "" : " (turned off)"}`);
    res.status(200).json({ success: true, coupon });
  } catch (error) {
    if (error.code === 11000) return fail(res, 409, dupMessage(normalizeCode(req.body.code)));
    console.error("ADMIN COUPON UPDATE ERROR 👉", error.message); fail(res, 500, "Could not save the coupon");
  }
};

export const deleteCoupon = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, "Invalid coupon");
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) return fail(res, 404, "Coupon not found");
    await audit(req, "Deleted coupon", `${coupon.code} (used ${coupon.usedCount} times)`);
    res.status(200).json({ success: true });
  } catch (error) { console.error("ADMIN COUPON DELETE ERROR 👉", error.message); fail(res, 500, "Could not delete the coupon"); }
};

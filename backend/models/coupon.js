import mongoose from "mongoose";

/** A discount code the super admin creates. Redemption is counted when a payment succeeds. */
const couponSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 200, default: "" },
    type: { type: String, enum: ["percent", "flat"], required: true },
    value: { type: Number, required: true, min: 1 },          // percent (1-100) or rupees off
    valueUsd: { type: Number, default: null },                // dollars off, for a flat coupon used on a US$ payment
    maxDiscount: { type: Number, default: null },             // rupee cap for percent coupons (null = no cap)
    plans: { type: [String], default: [] },                   // [] = every paid plan
    cycles: { type: [String], default: [] },                  // [] = monthly and yearly
    maxUses: { type: Number, default: null },                 // null = unlimited
    perUserLimit: { type: Number, default: 1 },               // how many times one account can use it
    usedCount: { type: Number, default: 0 },
    validFrom: { type: Date, default: null },
    validUntil: { type: Date, default: null },
    active: { type: Boolean, default: true },
}, { timestamps: true });

export const Coupon = mongoose.model("coupon", couponSchema);

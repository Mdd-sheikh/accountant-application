import mongoose, { Schema } from "mongoose";

/**
 * A referral partner (influencer, CA, accountant…). Completely separate from customer accounts:
 * its own login, its own token, and no access to anyone's business data.
 *
 * status: pending (applied, waiting for the super admin) → approved | rejected; approved ↔ suspended.
 * Only an approved partner has a referral code, so only an approved partner can ever earn.
 */
const partnerSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true },
  phone: { type: String, trim: true },
  password: { type: String, required: true, select: false },

  channel: { type: String, trim: true, maxlength: 400 },      // how they plan to promote (shown to the admin)
  link: { type: String, trim: true, maxlength: 200 },         // their website / Instagram / YouTube
  acceptedTermsAt: Date,

  status: { type: String, enum: ["pending", "approved", "rejected", "suspended"], default: "pending", index: true },
  code: { type: String, uppercase: true, trim: true },        // set when approved
  commissionPercent: { type: Number, default: null },         // null = use the programme's rate
  approvedAt: Date,
  approvedBy: String,
  rejectionReason: String,
  suspendedReason: String,

  clicks: { type: Number, default: 0 },

  // bank details: encrypted, never sent back to the partner. Only these safe hints are shown.
  bankEnc: { type: String, select: false },
  bankHint: String,
  panHint: String,
  bankUpdatedAt: Date,
  bankLockedUntil: Date,                                      // payouts paused until then after bank details were changed

  lastLoginAt: Date,
  resetTokenHash: { type: String, select: false },
  resetExpires: { type: Date, select: false },
}, { timestamps: true });

partnerSchema.index({ code: 1 }, { unique: true, partialFilterExpression: { code: { $type: "string" } } });

export const Partner = mongoose.model("partner", partnerSchema);

/**
 * Money a partner earned from one customer's first plan payment (amounts in paise).
 * One per referred customer (unique), so a customer can never earn twice, however many times a webhook repeats.
 *
 * status: pending (on hold, then withdrawable) → in_payout (asked for) → paid;  pending → reversed (refund / fraud).
 */
const commissionSchema = new Schema({
  partnerId: { type: Schema.Types.ObjectId, ref: "partner", required: true, index: true },
  referredUserId: { type: Schema.Types.ObjectId, required: true, unique: true },
  orderId: { type: String, required: true, unique: true },     // Razorpay order id
  paymentId: { type: String, index: true },
  plan: String,
  cycle: String,
  base: { type: Number, required: true },                      // what the customer paid
  percent: { type: Number, required: true },
  amount: { type: Number, required: true },                    // the commission
  status: { type: String, enum: ["pending", "in_payout", "paid", "reversed"], default: "pending", index: true },
  availableOn: { type: Date, required: true },
  payoutId: { type: Schema.Types.ObjectId, default: null, index: true },
  reversedAt: Date,
  reversedReason: String,
}, { timestamps: true });

export const Commission = mongoose.model("partnercommission", commissionSchema);

/** A withdrawal. The bank details are copied in (still encrypted) so a later change cannot redirect an earlier request. */
const payoutSchema = new Schema({
  partnerId: { type: Schema.Types.ObjectId, ref: "partner", required: true },      // indexed below (a plain index here would clash with the unique one)
  amount: { type: Number, required: true },                    // gross, paise
  tdsPercent: { type: Number, default: 0 },
  tds: { type: Number, default: 0 },
  net: { type: Number, required: true },                       // what is transferred
  count: Number,                                               // commissions in it
  status: { type: String, enum: ["requested", "paid", "rejected"], default: "requested", index: true },
  bankEnc: { type: String, select: false },
  bankHint: String,
  utr: String,                                                 // bank reference once paid
  paidAt: Date,
  rejectedReason: String,
  processedBy: String,
}, { timestamps: true });

// at most ONE open request per partner, enforced by the database (two quick clicks cannot make two payouts)
payoutSchema.index({ partnerId: 1 }, { unique: true, partialFilterExpression: { status: "requested" } });

export const Payout = mongoose.model("partnerpayout", payoutSchema);

import mongoose, { Schema } from "mongoose";

const User_Register_Schema = new Schema({

  name: {
    type: String,
    required: true,
    trim: true
  },

  // A person signs up with an email + password, or with a mobile number + OTP (then there is no
  // password and maybe no email), so neither is required on its own. Each one is unique when present
  // (see the partial indexes below).
  email: {
    type: String,
    lowercase: true,
    trim: true
  },

  phone: {
    type: String,          // digits with country code, e.g. 919876543210
    trim: true
  },

  password: {
    type: String           // empty for accounts that sign in with a mobile OTP or Google
  },

  avatar: { type: String, default: "" },           // profile picture URL (Cloudinary)
  avatarId: { type: String, select: false },       // Cloudinary id, so the old picture can be removed

  tokenVersion: { type: Number, default: 0 },       // raised to sign every device out (see utils/session.js)
  lastSeenAt: Date,                                 // last time this person used the app (updated at most every 10 minutes)
  suspended: { type: Boolean, default: false },     // switched off by the super admin
  suspendedReason: String,
  demoUsedAt: Date,                                 // the one-time demo was created (it can only be tried once)
  digestEmail: { type: Boolean, default: false },   // email the daily summary each morning
  marketingOptOut: { type: Boolean, default: false }, // clicked unsubscribe on a "we miss you" email
  lastNudgeAt: Date,                                // last "we miss you" email
  nudgeCount: { type: Number, default: 0 },         // how many of them were sent
  lastDigestAt: Date,

  // which referral partner brought this person. Set once, when the account is created, and never changed after.
  referredBy: { type: mongoose.Schema.Types.ObjectId, ref: "partner", index: true },
  referredAt: Date,

  // read-only link for the accountant (only a hash of it is kept)
  caTokenHash: { type: String, select: false },
  caExpiresAt: Date,
  caCreatedAt: Date,

  googleId: {
    type: String           // Google's stable id for the person ("sub"); set by "Continue with Google"
  },

  // ---- team access ----
  // Account owners have no ownerId. A team member points at the owner whose
  // data they work on; their role limits what they may change.
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User_Registration",
    index: true
  },
  role: {
    type: String,
    enum: ["admin", "staff", "viewer"],   // owners keep this empty
  },
  active: { type: Boolean, default: true },

  // password reset (token is stored only as a hash)
  resetTokenHash: { type: String, select: false },
  resetExpires: { type: Date, select: false },

}, { timestamps: true, autoIndex: false });      // indexes are created by ensureUserIndexes() below

// unique only when the field really exists, so many mobile-only accounts can have no email
User_Register_Schema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: "string" } } });
User_Register_Schema.index({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: "string" } } });
User_Register_Schema.index({ googleId: 1 }, { unique: true, partialFilterExpression: { googleId: { $type: "string" } } });

export const UserRegister = mongoose.model("User_Registration", User_Register_Schema);

/**
 * Run once after the database connects. Older databases have a plain unique index on `email`,
 * which would stop two mobile-only accounts (no email) from existing, so it is replaced by the
 * partial one above.
 */
export const ensureUserIndexes = async () => {
  try {
    let existing = [];
    try { existing = await UserRegister.collection.indexes(); } catch { /* collection does not exist yet */ }
    const old = existing.find((i) => i.name === "email_1");
    if (old && !old.partialFilterExpression) await UserRegister.collection.dropIndex("email_1");
    await UserRegister.createIndexes();
  } catch (error) {
    console.error("USER INDEX ERROR 👉", error.message);
  }
};

import mongoose, { Schema } from "mongoose";

// One row per mobile number and purpose. Holds only a HASH of the code, never the code itself.
const OtpSchema = new Schema({
  phone: { type: String, required: true },                    // 919876543210
  purpose: { type: String, enum: ["login", "register"], required: true },
  hash: { type: String, default: "" },                        // HMAC of phone + code ("" once used)
  name: { type: String, default: "" },                        // the name typed on the sign-up form
  attempts: { type: Number, default: 0 },                     // wrong tries for the current code
  codeExpiresAt: { type: Date, default: () => new Date(0) },  // when the current code stops working
  lastSentAt: { type: Date, default: () => new Date(0) },
  windowStart: { type: Date, default: () => new Date() },     // start of the hourly send allowance
  sentInWindow: { type: Number, default: 0 },
  purgeAt: { type: Date, required: true },                    // the row is deleted automatically after this
}, { timestamps: true });

OtpSchema.index({ phone: 1, purpose: 1 }, { unique: true });
OtpSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

export const Otp = mongoose.model("Otp", OtpSchema);

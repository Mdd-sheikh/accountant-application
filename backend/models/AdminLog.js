import mongoose from "mongoose";

/** Every change the super admin makes, so there is always a record of who changed what and when. */
const adminLogSchema = new mongoose.Schema({
  adminEmail: String,
  action: { type: String, required: true },       // e.g. "Changed plan"
  detail: String,                                 // e.g. "anil@example.com: free → premium (monthly)"
  targetUserId: mongoose.Schema.Types.ObjectId,
  ip: String,
}, { timestamps: { createdAt: true, updatedAt: false } });

adminLogSchema.index({ createdAt: -1 });
adminLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2 * 365 * 24 * 3600 });

export const AdminLog = mongoose.model("adminlog", adminLogSchema);

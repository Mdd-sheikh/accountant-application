import mongoose from "mongoose";

/** Who did what, newest first. Written automatically for every change made through the API. */
const activitySchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },   // the account (owner)
    actorId: mongoose.Schema.Types.ObjectId,
    actorName: String,
    actorRole: String,
    action: { type: String, required: true },     // e.g. "Created invoice"
    detail: String,                               // e.g. "INV/2026/0007"
    method: String,
    path: String,
}, { timestamps: { createdAt: true, updatedAt: false } });

// keep roughly a year of history without any maintenance
activitySchema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * 24 * 3600 });
activitySchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model("activity", activitySchema);

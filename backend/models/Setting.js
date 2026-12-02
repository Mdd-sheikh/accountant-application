import mongoose from "mongoose";

/** Small key → value store the super admin can change from the admin dashboard (plans, announcement…). */
const settingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: mongoose.Schema.Types.Mixed,
}, { timestamps: true });

export const Setting = mongoose.model("setting", settingSchema);

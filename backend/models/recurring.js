import mongoose from "mongoose";

export const FREQUENCIES = ["weekly", "monthly", "quarterly", "yearly"];

/**
 * A schedule that issues the same invoice again and again.
 * `template` is the invoice payload exactly as the app sends it, so each run
 * goes through the normal invoice creation path (totals, stock, numbering).
 */
const recurringSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User_Registration", required: true, index: true },

    title: { type: String, trim: true, maxlength: 120 },
    customerName: String,            // for listing only
    amount: Number,                  // for listing only

    template: { type: mongoose.Schema.Types.Mixed, required: true },

    frequency: { type: String, enum: FREQUENCIES, required: true },
    dueDays: { type: Number, default: 15, min: 0, max: 365 },

    nextRunDate: { type: Date, required: true, index: true },
    endDate: Date,
    active: { type: Boolean, default: true, index: true },

    emailCustomer: { type: Boolean, default: false },

    lastRunAt: Date,
    lastInvoiceNumber: String,
    generatedCount: { type: Number, default: 0 },
    lastError: String
}, { timestamps: true });

export default mongoose.model("recurring", recurringSchema);

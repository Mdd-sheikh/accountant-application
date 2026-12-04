import mongoose from "mongoose";

/** One per account: which paid plan it is on and until when. No document = Free plan. */
const subscriptionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User_Registration", required: true, unique: true },

    plan: { type: String, enum: ["free", "standard", "premium"], default: "free" },
    cycle: { type: String, enum: ["monthly", "yearly"] },
    currentPeriodStart: Date,
    currentPeriodEnd: Date,

    // mobile number from the last payment (used for WhatsApp notices)
    contact: String,
    // which expiry reminder was already sent for which period end
    remind7For: Date,
    remind1For: Date,
    remindExpiredFor: Date,

    // every successful payment, newest last
    payments: [{
        orderId: String,
        paymentId: String,
        plan: String,
        cycle: String,
        amount: Number,            // paise (INR) or cents (USD)
        currency: { type: String, default: "INR" },
        paidAt: { type: Date, default: Date.now },
        source: String,            // "admin" = plan set by the super admin (not money received)
        note: String,
    }],
}, { timestamps: true });

export default mongoose.model("subscription", subscriptionSchema);

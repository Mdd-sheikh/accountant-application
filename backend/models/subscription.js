import mongoose from "mongoose";

/** One per account: which paid plan it is on and until when. No document = Free plan. */
const subscriptionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User_Registration", required: true, unique: true },

    plan: { type: String, enum: ["free", "standard", "premium"], default: "free" },
    cycle: { type: String, enum: ["monthly", "yearly"] },
    currentPeriodStart: Date,
    currentPeriodEnd: Date,

    // every successful payment, newest last
    payments: [{
        orderId: String,
        paymentId: String,
        plan: String,
        cycle: String,
        amount: Number,            // paise
        paidAt: { type: Date, default: Date.now },
    }],
}, { timestamps: true });

export default mongoose.model("subscription", subscriptionSchema);

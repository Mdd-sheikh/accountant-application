import mongoose from "mongoose";

/** A checkout the server started. The amount lives here, so the browser can never choose its own price. */
const billingOrderSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    plan: { type: String, enum: ["standard", "premium"], required: true },
    cycle: { type: String, enum: ["monthly", "yearly"], required: true },
    amount: { type: Number, required: true },                 // paise (INR) or cents (USD)
    currency: { type: String, enum: ["INR", "USD"], default: "INR" },
    razorpayOrderId: { type: String, required: true, unique: true },
    couponCode: { type: String, default: null },              // set when a discount code was applied
    discount: { type: Number, default: 0 },                   // paise taken off the plan price
    status: { type: String, enum: ["created", "paid"], default: "created" },
    paymentId: String,
    paidAt: Date,
}, { timestamps: true });

export default mongoose.model("billingOrder", billingOrderSchema);

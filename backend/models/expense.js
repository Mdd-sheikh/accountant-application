import mongoose from "mongoose";

export const EXPENSE_CATEGORIES = [
    "Rent", "Salary", "Utilities", "Travel", "Office supplies", "Marketing",
    "Raw material", "Professional fees", "Repairs", "Insurance", "Taxes & fees", "Other"
];

const expenseSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User_Registration", required: true, index: true },
    date: { type: Date, default: Date.now },
    category: { type: String, enum: EXPENSE_CATEGORIES, default: "Other" },
    vendor: { type: String, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 300 },
    billNumber: { type: String, trim: true, maxlength: 60 },

    amount: { type: Number, required: true, min: 0 },     // before GST
    gstRate: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },              // input GST paid
    totalAmount: { type: Number, required: true },

    paymentMode: { type: String, default: "Cash" }
}, { timestamps: true });

export const Expense = mongoose.model("expense", expenseSchema);

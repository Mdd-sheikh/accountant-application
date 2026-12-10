import mongoose from "mongoose";
import { deriveStatus, balanceOf } from "../utils/invoiceStatus.js";

const invoiceItemSchema = new mongoose.Schema({
    itemId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Item",
    },
    name: String,
    price: Number,
    quantity: Number,
    discount: { type: Number, default: 0 },
    gstRate: { type: Number, default: 0 },
    taxable: Number,
    taxAmount: Number,
    total: Number,

    hsnCode: String
});

// a payment received against an invoice
const paymentSchema = new mongoose.Schema({
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, default: "Cash" },   // Cash | Bank | UPI | Cheque | Other
    date: { type: Date, default: Date.now },
    note: { type: String, trim: true, maxlength: 200 },
    // set when the payment is a credit note adjustment
    refType: { type: String },
    refId: { type: mongoose.Schema.Types.ObjectId }
}, { _id: true });

const invoiceSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    invoiceNumber: {
        type: String,
        required: true
    },

    company: {
        companyId: mongoose.Schema.Types.ObjectId,
        name: String,
        gst: String,
        gstEnabled: { type: Boolean, default: true },
        address: String,

        companyMobileNo: String,
        companyEmail: String,
        companyLogo: String
    },

    customer: {
        customerId: mongoose.Schema.Types.ObjectId,
        name: String,
        phone: String,
        address: String,

        customerGst: String,
        customerEmail: String
    },

    signature: {
        signatureId: mongoose.Schema.Types.ObjectId,
        imageUrl: String
    },

    items: [invoiceItemSchema],

    subTotal: Number,
    cgst: Number,
    sgst: Number,
    igst: Number,
    additionalCharges: { type: Number, default: 0 },
    totalAmount: Number,

    Receipt: String,
    Remark: String,

    date: {
        type: Date,
        default: Date.now
    },

    placeOfSupply: String,

    // ---- payment tracking (added; old invoices fall back to defaults) ----
    dueDate: Date,
    paidAmount: { type: Number, default: 0 },
    payments: [paymentSchema],
    // only "cancelled" is stored; paid / partial / overdue are derived (see utils/invoiceStatus.js)
    status: { type: String, enum: ["active", "cancelled"], default: "active" },
    cancelledAt: Date,

    stockMoves: [{ name: String, qty: Number }],       // stock taken out when the invoice was issued
    isDemo: { type: Boolean, default: false },      // sample data from "Try the demo"
    remindersSent: { type: Number, default: 0 },
    lastReminderAt: Date,
    preDueReminderAt: Date,         // the "due soon" heads-up went out
    dueDayReminderAt: Date,         // the "due today" nudge went out
    recurringId: { type: mongoose.Schema.Types.ObjectId, ref: "recurring" },

    terms: { type: String, trim: true, maxlength: 2000 },
    shareToken: { type: String, index: true, sparse: true }

}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

invoiceSchema.virtual("displayStatus").get(function () {
    return deriveStatus(this);
});
invoiceSchema.virtual("balance").get(function () {
    return this.status === "cancelled" ? 0 : balanceOf(this);
});

export default mongoose.model("invoice", invoiceSchema);

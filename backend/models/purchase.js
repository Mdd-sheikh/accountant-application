import mongoose from "mongoose";
import { deriveStatus, balanceOf } from "../utils/invoiceStatus.js";

const lineSchema = new mongoose.Schema({
    name: String,
    price: Number,
    quantity: Number,
    discount: { type: Number, default: 0 },
    gstRate: { type: Number, default: 0 },
    taxable: Number,
    taxAmount: Number,
    total: Number,
    hsnCode: String,
    unit: String
});

const paymentSchema = new mongoose.Schema({
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, default: "Cash" },
    date: { type: Date, default: Date.now },
    note: { type: String, trim: true, maxlength: 200 }
});

/** A bill received from a supplier. Money goes out, input GST comes in. */
const purchaseSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User_Registration", required: true, index: true },

    purchaseNumber: { type: String, required: true },      // our own series: PUR/2026/0001
    billNumber: { type: String, trim: true, maxlength: 60 }, // the supplier's invoice number

    supplier: {
        name: { type: String, required: true, trim: true },
        gst: { type: String, trim: true },
        phone: { type: String, trim: true },
        email: { type: String, trim: true },
        address: { type: String, trim: true }
    },

    items: [lineSchema],

    subTotal: Number,
    cgst: Number,
    sgst: Number,
    igst: Number,
    additionalCharges: { type: Number, default: 0 },
    totalAmount: Number,

    date: { type: Date, default: Date.now },
    dueDate: Date,
    notes: { type: String, trim: true, maxlength: 1000 },

    paidAmount: { type: Number, default: 0 },
    payments: [paymentSchema],

    addToStock: { type: Boolean, default: false },
    stockMoves: [{ name: String, qty: Number }],

    status: { type: String, enum: ["active", "cancelled"], default: "active" },
    cancelledAt: Date
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

purchaseSchema.virtual("displayStatus").get(function () { return deriveStatus(this); });
purchaseSchema.virtual("balance").get(function () {
    return this.status === "cancelled" ? 0 : balanceOf(this);
});

export default mongoose.model("purchase", purchaseSchema);

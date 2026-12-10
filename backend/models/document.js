import mongoose from "mongoose";
import { DOCUMENT_TYPES } from "../utils/documentBuilder.js";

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

/**
 * One collection for every non-invoice sales document. `type` tells them apart:
 * quotation | proforma | challan | creditnote | salesreturn
 */
const documentSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User_Registration", required: true, index: true },
    type: { type: String, enum: DOCUMENT_TYPES, required: true, index: true },
    docNumber: { type: String, required: true },

    company: {
        companyId: mongoose.Schema.Types.ObjectId,
        name: String, gst: String, address: String,
        gstEnabled: { type: Boolean, default: true }, companyMobileNo: String, companyEmail: String, companyLogo: String
    },
    customer: {
        customerId: mongoose.Schema.Types.ObjectId,
        name: String, phone: String, address: String,
        customerGst: String, customerEmail: String
    },
    signature: { signatureId: mongoose.Schema.Types.ObjectId, imageUrl: String },

    items: [lineSchema],

    subTotal: Number,
    cgst: Number,
    sgst: Number,
    igst: Number,
    additionalCharges: { type: Number, default: 0 },
    totalAmount: Number,

    date: { type: Date, default: Date.now },
    validUntil: Date,               // quotation / proforma validity, challan delivery date
    placeOfSupply: String,

    notes: { type: String, trim: true, maxlength: 1000 },
    terms: { type: String, trim: true, maxlength: 2000 },
    reason: { type: String, trim: true, maxlength: 300 },   // credit note / sales return

    // challan transport
    vehicleNo: { type: String, trim: true, maxlength: 30 },
    transporter: { type: String, trim: true, maxlength: 80 },

    // credit note / sales return pointing at the invoice it relates to
    refInvoice: { invoiceId: mongoose.Schema.Types.ObjectId, invoiceNumber: String },

    status: { type: String, required: true },
    convertedTo: { type: { type: String }, id: mongoose.Schema.Types.ObjectId, number: String },

    stockMoves: [{ name: String, qty: Number }],      // stock put back by a sales return

    shareToken: { type: String, index: true, sparse: true }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// quotations that were never answered show as "expired" once their validity passes
documentSchema.virtual("displayStatus").get(function () {
    if (["quotation", "proforma"].includes(this.type)
        && ["draft", "sent"].includes(this.status)
        && this.validUntil && new Date(this.validUntil) < new Date()) {
        return "expired";
    }
    return this.status;
});

documentSchema.index({ userId: 1, type: 1, docNumber: 1 });

export default mongoose.model("document", documentSchema);

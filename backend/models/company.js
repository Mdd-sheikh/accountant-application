import mongoose from 'mongoose'

const companySchema = mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User_Registration",
        required: true
    },
    isDemo: { type: Boolean, default: false },
    compnayName: {
        type: String
    },
    companyGST: {
        type: String,
    },
    // false = the business does not charge GST (not registered / composition): no GST on its invoices
    gstEnabled: { type: Boolean, default: true },
    companyMobileNo: {
        type: String
    },
    companyEmail: {
        type: String
    },
    companyAddress: {
        type: String
    },
    companyPincode: {
        type: String
    },
    companyCity: {
        type: String
    },
    companyProfile: {
        type: String
    },
    cloudinary_id: {
        type: String
    },
    // how this company's invoices look when printed
    pdfTemplate: { type: String, enum: ["modern", "classic", "minimal", "service", "retail"], default: "modern" },
    pdfAccent: { type: String, default: "#2a6ef5" },

    // how customers can pay (printed on invoices, shown on the share page)
    upiId: { type: String, trim: true },
    bankAccountName: { type: String, trim: true },
    bankName: { type: String, trim: true },
    bankAccountNumber: { type: String, trim: true },
    bankIfsc: { type: String, trim: true, uppercase: true },
    bankBranch: { type: String, trim: true },

    // every bank account the business can be paid into. The first one is also
    // mirrored into the single bank* fields above, which invoices/PDFs read.
    bankAccounts: [{
        accountName: { type: String, trim: true },
        bankName: { type: String, trim: true },
        accountNumber: { type: String, trim: true },
        ifsc: { type: String, trim: true, uppercase: true },
        branch: { type: String, trim: true }
    }],

    // automatic overdue reminders by email
    remindersEnabled: { type: Boolean, default: false },
    reminderAfterDays: { type: Number, default: 1, min: 0, max: 60 },
    reminderEveryDays: { type: Number, default: 7, min: 1, max: 60 },
    reminderMax: { type: Number, default: 3, min: 1, max: 10 },
    reminderBeforeDays: { type: Number, default: 2, min: 0, max: 30 },     // heads-up this many days before the due date (0 = off)
    reminderOnDue: { type: Boolean, default: true }                         // a nudge on the due date
}, { timestamps: true })

const companymodel = mongoose.model("company", companySchema)

// An old global unique index on companyGST made every second company with no GSTIN (empty value) fail with E11000.
// Duplicate GSTINs are already checked per user in the controller, so the index is dropped if it still exists.
export const ensureCompanyIndexes = async () => {
    try {
        const indexes = await companymodel.collection.indexes();
        if (indexes.some((i) => i.name === "companyGST_1")) {
            await companymodel.collection.dropIndex("companyGST_1");
            console.log("Dropped old companyGST_1 unique index");
        }
    } catch (error) {
        console.log("COMPANY INDEX ERROR", error.message);
    }
};
export default companymodel;
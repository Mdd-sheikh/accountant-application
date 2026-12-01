import mongoose from 'mongoose'

const companySchema = mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User_Registration",
        required: true
    },
    compnayName: {
        type: String
    },
    companyGST: {
        type: String,
    },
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
    pdfTemplate: { type: String, enum: ["modern", "classic", "minimal"], default: "modern" },
    pdfAccent: { type: String, default: "#2a6ef5" },

    // how customers can pay (printed on invoices, shown on the share page)
    upiId: { type: String, trim: true },
    bankAccountName: { type: String, trim: true },
    bankName: { type: String, trim: true },
    bankAccountNumber: { type: String, trim: true },
    bankIfsc: { type: String, trim: true, uppercase: true },
    bankBranch: { type: String, trim: true },

    // automatic overdue reminders by email
    remindersEnabled: { type: Boolean, default: false },
    reminderAfterDays: { type: Number, default: 1, min: 0, max: 60 },
    reminderEveryDays: { type: Number, default: 7, min: 1, max: 60 },
    reminderMax: { type: Number, default: 3, min: 1, max: 10 }
}, { timestamps: true })

const companymodel = mongoose.model("company", companySchema)
export default companymodel;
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
    pdfAccent: { type: String, default: "#2a6ef5" }
}, { timestamps: true })

const companymodel = mongoose.model("company", companySchema)
export default companymodel;
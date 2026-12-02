import companymodel from "../models/company.js";
import cloudinary from "../config/cloudary.js";
import { UPI_RE, IFSC_RE, ACCOUNT_RE } from "../utils/payments.js";
import { getPlanState } from "../utils/plans.js";

// validate gst number


export const CtreateCompany = async (req, res) => {
    try {

        // ✅ auth check


        const {
            compnayName,
            companyGST,
            companyMobileNo,
            companyEmail,
            companyAddress,
            companyPincode,
            companyCity
        } = req.body;

        // ✅ duplicate GST check
        const existing = await companymodel.findOne({ companyGST, userId: req.userId });
        if (existing) {
            return res.status(400).json({
                success: false,
                message: "Company with this GST already exists"
            });
        }

        // ✅ clean create (like your customer function)
        const company = await companymodel.create({
            compnayName,
            companyGST,
            companyMobileNo,
            companyEmail,
            companyAddress,
            companyPincode,
            companyCity,
            userId: req.userId   // 🔥 important 
        });

        return res.status(201).json({
            success: true,
            message: "Company created successfully",
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const GetCompanyData = async (req, res) => {
    try {

        // ✅ extra safety (optional but good)

        const companydata = await companymodel.find({
            userId: req.user._id
        });

        return res.status(200).json({
            success: true,
            companydata
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};




export const updateCompanydata = async (req, res) => {
    try {
        const userId = req.user._id;

        const existingCompany = await companymodel.findOne({ userId });

        if (!existingCompany) {
            return res.status(404).json({
                success: false,
                message: "Company not found",
            });
        }

        // only these fields may be changed by the client (never userId etc.)
        const allowed = [
            "compnayName", "companyGST", "companyMobileNo", "companyEmail",
            "companyAddress", "companyPincode", "companyCity", "pdfTemplate", "pdfAccent",
            "upiId", "bankAccountName", "bankName", "bankAccountNumber", "bankIfsc", "bankBranch",
            "remindersEnabled", "reminderAfterDays", "reminderEveryDays", "reminderMax", "reminderBeforeDays", "reminderOnDue"
        ];
        const updates = {};
        allowed.forEach((key) => {
            if (req.body[key] !== undefined) updates[key] = req.body[key];
        });

        // the invoice design is a Standard+ tool: other plans keep what they have
        if (updates.pdfTemplate !== undefined || updates.pdfAccent !== undefined) {
            const st = await getPlanState(req.user?._id || userId);
            if (st.locks && !st.features.design) { delete updates.pdfTemplate; delete updates.pdfAccent; }
        }

        // payment details must look right, or customers would send money to nowhere
        const bad = (msg) => res.status(400).json({ success: false, message: msg });
        if (updates.upiId && !UPI_RE.test(String(updates.upiId).trim())) return bad("That UPI ID looks wrong. It should look like name@bank.");
        if (updates.bankIfsc && !IFSC_RE.test(String(updates.bankIfsc).trim().toUpperCase())) return bad("That IFSC code looks wrong (for example HDFC0001234).");
        if (updates.bankAccountNumber && !ACCOUNT_RE.test(String(updates.bankAccountNumber).trim())) return bad("The bank account number should be 6–18 digits.");
        if (updates.remindersEnabled !== undefined) updates.remindersEnabled = updates.remindersEnabled === true || updates.remindersEnabled === "true";
        if (updates.reminderOnDue !== undefined) updates.reminderOnDue = updates.reminderOnDue === true || updates.reminderOnDue === "true";
        for (const k of ["reminderAfterDays", "reminderEveryDays", "reminderMax", "reminderBeforeDays"]) {
            if (updates[k] !== undefined) updates[k] = Math.max(0, Math.min(60, Number(updates[k]) || 0));
        }

        // multer-storage-cloudinary has already uploaded the file, so reuse its result
        if (req.file) {
            if (existingCompany.cloudinary_id) {
                await cloudinary.uploader.destroy(existingCompany.cloudinary_id);
            }
            updates.companyProfile = req.file.path;
            updates.cloudinary_id = req.file.filename;
        }

        const updatedCompany = await companymodel.findOneAndUpdate(
            { userId },
            updates,
            { new: true }
        );

        return res.status(200).json({
            success: true,
            message: "Company updated successfully",
            company: updatedCompany
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

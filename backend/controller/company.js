import companymodel from "../models/company.js";
import cloudinary from "../config/cloudary.js";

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
            "companyAddress", "companyPincode", "companyCity", "pdfTemplate", "pdfAccent"
        ];
        const updates = {};
        allowed.forEach((key) => {
            if (req.body[key] !== undefined) updates[key] = req.body[key];
        });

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

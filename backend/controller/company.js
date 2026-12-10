import mongoose from "mongoose";
import companymodel from "../models/company.js";
import Invoice from "../models/invoice.js";
import DocumentModel from "../models/document.js";
import cloudinary from "../config/cloudary.js";
import { UPI_RE, IFSC_RE, ACCOUNT_RE } from "../utils/payments.js";
import { PlanError, assertFeature, sendPlanError } from "../utils/plans.js";
import { PDF_TEMPLATES } from "../utils/generateHTML.js";

const GST_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const MAX_BANKS = 10;
const fail = (res, msg, code = 400) => res.status(code).json({ success: false, message: msg });

// mirror the first bank account into the single bank* fields that PDFs and the share page read
const syncLegacyBank = (company) => {
    const first = company.bankAccounts?.[0];
    company.bankAccountName = first?.accountName || "";
    company.bankName = first?.bankName || "";
    company.bankAccountNumber = first?.accountNumber || "";
    company.bankIfsc = first?.ifsc || "";
    company.bankBranch = first?.branch || "";
};

// companies saved before multiple accounts existed carry one account in the old fields
const migrateLegacyBank = async (company) => {
    if (company.bankAccounts?.length || !(company.bankAccountNumber && company.bankIfsc)) return;
    company.bankAccounts.push({
        accountName: company.bankAccountName, bankName: company.bankName,
        accountNumber: company.bankAccountNumber, ifsc: company.bankIfsc, branch: company.bankBranch
    });
    await company.save();
};

// validates a bank account body; returns [clean, errorMessage]
const cleanBank = (b = {}) => {
    const acc = {
        accountName: String(b.accountName || "").trim().slice(0, 100),
        bankName: String(b.bankName || "").trim().slice(0, 100),
        accountNumber: String(b.accountNumber || "").trim(),
        ifsc: String(b.ifsc || "").trim().toUpperCase(),
        branch: String(b.branch || "").trim().slice(0, 100)
    };
    if (!acc.bankName) return [null, "Bank name is required."];
    if (!ACCOUNT_RE.test(acc.accountNumber)) return [null, "The bank account number should be 6–18 digits."];
    if (!IFSC_RE.test(acc.ifsc)) return [null, "That IFSC code looks wrong (for example HDFC0001234)."];
    return [acc, null];
};

const findOwn = async (req) => mongoose.isValidObjectId(req.params.id)
    ? companymodel.findOne({ _id: req.params.id, userId: req.user._id })
    : null;


export const CtreateCompany = async (req, res) => {
    try {
        const {
            compnayName,
            companyGST,
            companyMobileNo,
            companyEmail,
            companyAddress,
            companyPincode,
            companyCity,
            gstEnabled
        } = req.body;

        const name = String(compnayName || "").trim();
        if (!name) return fail(res, "Business name is required");
        const withGst = !(gstEnabled === false || gstEnabled === "false");
        const gst = withGst ? String(companyGST || "").trim().toUpperCase() : "";
        if (gst && !GST_RE.test(gst)) return fail(res, "Invalid GSTIN format");

        // duplicate GST check (only when a GSTIN was given)
        if (gst) {
            const existing = await companymodel.findOne({ companyGST: gst, userId: req.userId });
            if (existing) return fail(res, "Company with this GST already exists");
        }

        const company = await companymodel.create({
            compnayName: name,
            companyGST: gst,
            gstEnabled: withGst,
            companyMobileNo,
            companyEmail,
            companyAddress,
            companyPincode,
            companyCity,
            userId: req.userId,
            ...(req.file ? { companyProfile: req.file.path, cloudinary_id: req.file.filename } : {})
        });

        return res.status(201).json({
            success: true,
            message: "Company created successfully",
            company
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
        const companydata = await companymodel.find({
            userId: req.user._id
        }).sort({ createdAt: 1 });
        for (const c of companydata) await migrateLegacyBank(c);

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

        // with an id, edit that company; without one (older clients) the first company
        const existingCompany = req.params.id
            ? await findOwn(req)
            : await companymodel.findOne({ userId }).sort({ createdAt: 1 });

        if (!existingCompany) {
            return res.status(404).json({
                success: false,
                message: "Company not found",
            });
        }

        // only these fields may be changed by the client (never userId etc.).
        // Bank details are managed through the /bank endpoints.
        const allowed = [
            "compnayName", "companyGST", "companyMobileNo", "companyEmail",
            "companyAddress", "companyPincode", "companyCity", "gstEnabled", "pdfTemplate", "pdfAccent",
            "upiId",
            "remindersEnabled", "reminderAfterDays", "reminderEveryDays", "reminderMax", "reminderBeforeDays", "reminderOnDue"
        ];
        const updates = {};
        allowed.forEach((key) => {
            if (req.body[key] !== undefined) updates[key] = req.body[key];
        });

        const bad = (msg) => fail(res, msg);

        // the invoice design is a Standard+ tool. Say so, rather than pretending the colour was saved.
        if (updates.pdfTemplate !== undefined || updates.pdfAccent !== undefined) {
            await assertFeature(req.user?._id || userId, "design");
            if (updates.pdfTemplate !== undefined && !PDF_TEMPLATES.includes(updates.pdfTemplate)) return bad("Choose one of the invoice designs.");
            if (updates.pdfAccent !== undefined && !/^#[0-9a-f]{6}$/i.test(String(updates.pdfAccent))) return bad("The brand colour must look like #2a6ef5.");
        }

        // payment details must look right, or customers would send money to nowhere
        if (updates.upiId && !UPI_RE.test(String(updates.upiId).trim())) return bad("That UPI ID looks wrong. It should look like name@bank.");
        if (updates.compnayName !== undefined && !String(updates.compnayName).trim()) return bad("Business name is required");
        if (updates.gstEnabled !== undefined) updates.gstEnabled = !(updates.gstEnabled === false || updates.gstEnabled === "false");
        if (updates.companyGST !== undefined) {
            updates.companyGST = String(updates.companyGST).trim().toUpperCase();
            if (updates.companyGST && !GST_RE.test(updates.companyGST)) return bad("Invalid GSTIN format");
        }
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
            { _id: existingCompany._id, userId },
            updates,
            { new: true }
        );

        return res.status(200).json({
            success: true,
            message: "Company updated successfully",
            company: updatedCompany
        });

    } catch (error) {
        if (error instanceof PlanError) return sendPlanError(res, error);
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

export const deleteCompany = async (req, res) => {
    try {
        const company = await findOwn(req);
        if (!company) return fail(res, "Company not found", 404);

        const total = await companymodel.countDocuments({ userId: req.user._id });
        if (total <= 1) return fail(res, "You need at least one company. Edit this one instead.");

        // keep the books intact: a company that issued documents cannot be removed
        const used = (await Invoice.exists({ userId: req.user._id, "company.companyId": company._id }))
            || (await DocumentModel.exists({ userId: req.user._id, "company.companyId": company._id }));
        if (used) return fail(res, "This company has invoices or documents, so it cannot be deleted.");

        if (company.cloudinary_id) await cloudinary.uploader.destroy(company.cloudinary_id).catch(() => {});
        await companymodel.deleteOne({ _id: company._id });
        return res.status(200).json({ success: true, message: "Company deleted" });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

/* ---------- bank accounts ---------- */

export const addBankAccount = async (req, res) => {
    try {
        const company = await findOwn(req);
        if (!company) return fail(res, "Company not found", 404);
        await migrateLegacyBank(company);
        if (company.bankAccounts.length >= MAX_BANKS) return fail(res, `You can add up to ${MAX_BANKS} bank accounts.`);
        const [acc, err] = cleanBank(req.body);
        if (err) return fail(res, err);
        if (company.bankAccounts.some((b) => b.accountNumber === acc.accountNumber && b.ifsc === acc.ifsc)) return fail(res, "This bank account is already added.");
        company.bankAccounts.push(acc);
        syncLegacyBank(company);
        await company.save();
        return res.status(201).json({ success: true, message: "Bank account added", company });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const updateBankAccount = async (req, res) => {
    try {
        const company = await findOwn(req);
        const bank = company?.bankAccounts.id(req.params.bankId);
        if (!bank) return fail(res, "Bank account not found", 404);
        const [acc, err] = cleanBank(req.body);
        if (err) return fail(res, err);
        bank.set(acc);
        syncLegacyBank(company);
        await company.save();
        return res.status(200).json({ success: true, message: "Bank account updated", company });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteBankAccount = async (req, res) => {
    try {
        const company = await findOwn(req);
        const bank = company?.bankAccounts.id(req.params.bankId);
        if (!bank) return fail(res, "Bank account not found", 404);
        bank.deleteOne();
        syncLegacyBank(company);
        await company.save();
        return res.status(200).json({ success: true, message: "Bank account removed", company });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

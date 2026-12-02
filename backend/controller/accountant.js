// A read-only link for the owner's accountant (CA). No login, no account: the long random link is the key, it
// expires, and the owner can switch it off at any time. Only a hash of the link is stored.

import crypto from "crypto";
import { UserRegister } from "../models/User.js";
import invoice from "../models/invoice.js";
import documentModel from "../models/document.js";
import { Expense } from "../models/expense.js";
import Purchase from "../models/purchase.js";
import companymodel from "../models/company.js";
import { balanceOf, round2 } from "../utils/invoiceStatus.js";
import { PlanError, assertFeature, sendPlanError } from "../utils/plans.js";

const sha = (t) => crypto.createHash("sha256").update(String(t)).digest("hex");
const TOKEN_RE = /^[A-Za-z0-9_-]{30,60}$/;
const ownerOnly = (req, res) => {
  if (req.actor?.ownerId) { res.status(403).json({ success: false, message: "Only the account owner can manage the accountant link" }); return false; }
  return true;
};

// GET /user/accountant-link
export const linkStatus = async (req, res) => {
  const u = await UserRegister.findById(req.user._id).select("caExpiresAt caCreatedAt");
  const active = !!u?.caExpiresAt && u.caExpiresAt > new Date();
  res.status(200).json({ success: true, active, expiresAt: active ? u.caExpiresAt : null, createdAt: active ? u.caCreatedAt : null });
};

// POST /user/accountant-link   { days?: 7 | 30 | 90 }   → the link is returned this once, and cannot be shown again
export const createLink = async (req, res) => {
  try {
    if (!ownerOnly(req, res)) return;
    await assertFeature(req.user._id, "accountant");
    const days = [7, 30, 90].includes(Number(req.body.days)) ? Number(req.body.days) : 30;
    const token = crypto.randomBytes(30).toString("base64url");
    const expiresAt = new Date(Date.now() + days * 86400000);
    await UserRegister.updateOne({ _id: req.user._id }, { caTokenHash: sha(token), caExpiresAt: expiresAt, caCreatedAt: new Date() });
    res.status(201).json({ success: true, token, expiresAt });
  } catch (error) {
    if (error instanceof PlanError) return sendPlanError(res, error);
    console.error("CA LINK ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Could not create the link" });
  }
};

// DELETE /user/accountant-link
export const revokeLink = async (req, res) => {
  if (!ownerOnly(req, res)) return;
  await UserRegister.updateOne({ _id: req.user._id }, { $unset: { caTokenHash: "", caExpiresAt: "", caCreatedAt: "" } });
  res.status(200).json({ success: true, message: "The accountant link no longer works" });
};

// GET /public/accountant/:token   (no login)
export const getAccountantData = async (req, res) => {
  try {
    const token = req.params.token;
    if (!TOKEN_RE.test(token || "")) return res.status(404).json({ success: false, message: "This link is invalid or has expired." });

    const owner = await UserRegister.findOne({ caTokenHash: sha(token), caExpiresAt: { $gt: new Date() }, ownerId: { $exists: false } }).select("name caExpiresAt");
    if (!owner) return res.status(404).json({ success: false, message: "This link is invalid or has expired." });

    const since = new Date(); since.setMonth(since.getMonth() - 18);
    const userId = owner._id;
    const live = { userId, date: { $gte: since }, isDemo: { $ne: true } };
    const [company, inv, cn, exp, pur] = await Promise.all([
      companymodel.findOne({ userId }).select("compnayName companyGST").lean(),
      invoice.find({ ...live, status: { $ne: "cancelled" } }).sort({ date: -1 }).limit(5000)
        .select("invoiceNumber date dueDate customer.name customer.customerGst placeOfSupply subTotal cgst sgst igst totalAmount paidAmount items.hsnCode items.gstRate items.taxable items.taxAmount items.unit items.quantity").lean(),
      documentModel.find({ ...live, type: { $in: ["creditnote", "salesreturn"] }, status: { $ne: "cancelled" } }).sort({ date: -1 }).limit(2000)
        .select("docNumber type date customer.name customer.customerGst placeOfSupply subTotal cgst sgst igst totalAmount refInvoice.invoiceNumber").lean(),
      Expense.find({ userId, date: { $gte: since } }).sort({ date: -1 }).limit(5000).select("date category vendor description billNumber amount gstRate gstAmount totalAmount paymentMode").lean(),
      Purchase.find({ ...live, status: { $ne: "cancelled" } }).sort({ date: -1 }).limit(3000)
        .select("purchaseNumber billNumber date supplier.name supplier.gst subTotal cgst sgst igst totalAmount paidAmount").lean(),
    ]);

    res.status(200).json({
      success: true,
      business: { name: company?.compnayName || owner.name, gstin: company?.companyGST || "" },
      expiresAt: owner.caExpiresAt,
      generatedAt: new Date(),
      invoices: inv.map((i) => ({ ...i, balance: balanceOf(i) })),
      creditNotes: cn,
      expenses: exp,
      purchases: pur.map((p) => ({ ...p, balance: round2((p.totalAmount || 0) - (p.paidAmount || 0)) })),
    });
  } catch (error) {
    console.error("CA VIEW ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Something went wrong" });
  }
};

// Purchases: bills received from suppliers.

import mongoose from "mongoose";
import Purchase from "../models/purchase.js";
import { Item } from "../models/item.js";
import { toNum, round2, balanceOf } from "../utils/invoiceStatus.js";
import { buildLines, computeTotals } from "../utils/documentBuilder.js";
import { moveStock, reverseMoves } from "../utils/stock.js";

const isValidId = (id) => mongoose.isValidObjectId(id);
const fail = (res, code, message) => res.status(code).json({ success: false, message });

const nextPurchaseNumber = async (userId) => {
  const year = new Date().getFullYear();
  const last = await Purchase.findOne({ userId, purchaseNumber: new RegExp(`^PUR/${year}/`) }).sort({ createdAt: -1 });
  let next = 1;
  if (last) {
    const n = parseInt(last.purchaseNumber.split("/").pop(), 10);
    next = Number.isFinite(n) ? n + 1 : (await Purchase.countDocuments({ userId })) + 1;
  }
  return `PUR/${year}/${String(next).padStart(4, "0")}`;
};

export const previewPurchaseNumber = async (req, res) => {
  try {
    res.status(200).json({ success: true, purchaseNumber: await nextPurchaseNumber(req.user._id) });
  } catch (error) { fail(res, 500, error.message); }
};

// ================= CREATE =================
export const createPurchase = async (req, res) => {
  try {
    const userId = req.user._id;
    const { supplier, items, additionalCharges, date, dueDate, billNumber, notes, buyerGst,
      addToStock, createMissingItems, amountPaid, paymentMethod } = req.body;

    if (!supplier?.name?.trim()) return fail(res, 400, "Supplier name is required");
    if (!Array.isArray(items) || items.length === 0) return fail(res, 400, "Add at least one item");

    const { lines, error } = buildLines(items);
    if (error) return fail(res, 400, error);

    // GST type follows the two state digits of the supplier's and the buyer's GSTIN
    const buyerCode = String(buyerGst || "").slice(0, 2);
    const totals = computeTotals(lines, {
      additionalCharges,
      companyGst: supplier.gst,
      placeOfSupply: /^\d{2}$/.test(buyerCode) ? `${buyerCode} - buyer` : "",
    });

    const billDate = date ? new Date(date) : new Date();
    const paid = Math.min(Math.max(0, round2(amountPaid)), totals.totalAmount);

    const purchase = await Purchase.create({
      userId,
      purchaseNumber: await nextPurchaseNumber(userId),
      billNumber,
      supplier: {
        name: supplier.name.trim(), gst: (supplier.gst || "").trim().toUpperCase(),
        phone: supplier.phone, email: supplier.email, address: supplier.address,
      },
      items: lines,
      ...totals,
      date: billDate,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      notes,
      addToStock: !!addToStock,
      payments: paid > 0 ? [{ amount: paid, method: paymentMethod || "Cash", date: billDate, note: "Paid with bill" }] : [],
      paidAmount: paid,
    });

    // goods arrive: add to stock, optionally creating catalogue items we have not seen before
    let stockWarnings = [];
    if (addToStock) {
      if (createMissingItems) {
        for (const l of lines) {
          const exists = await Item.findOne({ userId, name: new RegExp(`^${l.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") });
          if (!exists) {
            await Item.create({ userId, name: l.name, hsnCode: l.hsnCode, unit: l.unit, gstRate: l.gstRate, price: l.price, quantity: 0 });
          }
        }
      }
      const { moves, warnings } = await moveStock(userId, lines, +1);
      stockWarnings = warnings;
      if (moves.length) { purchase.stockMoves = moves; await purchase.save(); }
    }

    res.status(201).json({ success: true, purchase, stockWarnings });
  } catch (error) {
    console.error("CREATE PURCHASE ERROR 👉", error);
    fail(res, 500, error.message);
  }
};

// ================= LIST / GET =================
export const listPurchases = async (req, res) => {
  try {
    const purchases = await Purchase.find({ userId: req.user._id }).sort({ date: -1, createdAt: -1 });
    res.status(200).json({ success: true, purchases });
  } catch (error) { fail(res, 500, error.message); }
};

export const getPurchase = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const purchase = await Purchase.findOne({ _id: req.params.id, userId: req.user._id });
    if (!purchase) return fail(res, 404, "Purchase not found");
    res.status(200).json({ success: true, purchase });
  } catch (error) { fail(res, 500, error.message); }
};

// ================= PAYMENT MADE =================
export const recordPurchasePayment = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const purchase = await Purchase.findOne({ _id: req.params.id, userId: req.user._id });
    if (!purchase) return fail(res, 404, "Purchase not found");
    if (purchase.status === "cancelled") return fail(res, 400, "Cancelled bills cannot be paid");

    const amount = round2(req.body.amount);
    const balance = balanceOf(purchase);
    if (!(amount > 0)) return fail(res, 400, "Enter a valid amount");
    if (amount > balance) return fail(res, 400, `Amount exceeds the balance of ₹${balance}`);

    purchase.payments.push({
      amount, method: req.body.method || "Cash",
      date: req.body.date ? new Date(req.body.date) : new Date(), note: req.body.note,
    });
    purchase.paidAmount = round2(toNum(purchase.paidAmount) + amount);
    await purchase.save();
    res.status(200).json({ success: true, message: "Payment recorded", purchase });
  } catch (error) { fail(res, 500, error.message); }
};

// ================= CANCEL =================
export const cancelPurchase = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const purchase = await Purchase.findOne({ _id: req.params.id, userId: req.user._id });
    if (!purchase) return fail(res, 404, "Purchase not found");
    if (purchase.status === "cancelled") return fail(res, 400, "Already cancelled");

    // take back the stock this bill added
    if (purchase.stockMoves?.length) {
      await reverseMoves(purchase.userId, purchase.stockMoves, -1);
      purchase.stockMoves = [];
    }
    purchase.status = "cancelled";
    purchase.cancelledAt = new Date();
    await purchase.save();
    res.status(200).json({ success: true, message: "Purchase cancelled", purchase });
  } catch (error) { fail(res, 500, error.message); }
};

import mongoose from "mongoose";
import { Expense, EXPENSE_CATEGORIES } from "../models/expense.js";
import { toNum, round2 } from "../utils/invoiceStatus.js";

const isValidId = (id) => mongoose.isValidObjectId(id);

// the client sends the pre-GST amount and a rate; totals are always rebuilt here
const parse = (body) => {
  const amount = round2(body.amount);
  if (!(amount > 0)) return { error: "Enter a valid amount" };

  const gstRate = Math.max(0, toNum(body.gstRate));
  const gstAmount = round2((amount * gstRate) / 100);

  return {
    data: {
      date: body.date ? new Date(body.date) : new Date(),
      category: EXPENSE_CATEGORIES.includes(body.category) ? body.category : "Other",
      vendor: body.vendor,
      description: body.description,
      billNumber: body.billNumber,
      paymentMode: body.paymentMode || "Cash",
      amount, gstRate, gstAmount,
      totalAmount: round2(amount + gstAmount),
    },
  };
};

export const createExpense = async (req, res) => {
  try {
    const { data, error } = parse(req.body);
    if (error) return res.status(400).json({ success: false, message: error });
    const expense = await Expense.create({ ...data, userId: req.user._id });
    res.status(201).json({ success: true, expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getExpenses = async (req, res) => {
  try {
    const expenses = await Expense.find({ userId: req.user._id }).sort({ date: -1, createdAt: -1 });
    res.status(200).json({ success: true, expenses, categories: EXPENSE_CATEGORIES });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateExpense = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid id" });
    const { data, error } = parse(req.body);
    if (error) return res.status(400).json({ success: false, message: error });

    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id }, data, { new: true }
    );
    if (!expense) return res.status(404).json({ success: false, message: "Expense not found" });
    res.status(200).json({ success: true, expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteExpense = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid id" });
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!expense) return res.status(404).json({ success: false, message: "Expense not found" });
    res.status(200).json({ success: true, message: "Expense deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

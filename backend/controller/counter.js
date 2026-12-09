// Counter billing: the day report (cash register close) and the items that sell the most.

import invoice from "../models/invoice.js";
import { COUNTER_TAG, buildCounterSummary, popularItems, istDayRange, istToday } from "../utils/counterTools.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const tagFilter = new RegExp(`^${COUNTER_TAG}`);

const dayBills = (userId, date) => {
  const { from, to } = istDayRange(date);
  return invoice.find({ userId, isDemo: { $ne: true }, Remark: tagFilter, createdAt: { $gte: from, $lt: to } })
    .select("status totalAmount paidAmount subTotal cgst sgst igst additionalCharges items payments createdAt date")
    .lean();
};

// ================= DAY REPORT =================
// GET /invoice/counter/summary?date=YYYY-MM-DD   (today in India when no date is given)
export const counterSummary = async (req, res) => {
  try {
    const requested = String(req.query.date || "");
    const date = DATE_RE.test(requested) && !Number.isNaN(Date.parse(requested)) ? requested : istToday();
    const userId = req.user._id;

    // the day before, so the report can say "up or down from yesterday"
    const prevDate = new Date(new Date(`${date}T12:00:00+05:30`).getTime() - 24 * 60 * 60 * 1000);
    const prev = new Date(prevDate.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const [today, before] = await Promise.all([dayBills(userId, date), dayBills(userId, prev)]);
    const summary = buildCounterSummary(today, { date });
    const yesterday = buildCounterSummary(before, { date: prev });

    res.status(200).json({ success: true, summary, previous: { date: prev, bills: yesterday.bills, total: yesterday.total } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ================= POPULAR ITEMS =================
// GET /invoice/counter/popular?days=30
export const counterPopular = async (req, res) => {
  try {
    const days = Math.min(90, Math.max(1, parseInt(req.query.days, 10) || 30));
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const bills = await invoice.find({ userId: req.user._id, isDemo: { $ne: true }, Remark: tagFilter, createdAt: { $gte: since } })
      .select("status items.name items.quantity")
      .lean();
    res.status(200).json({ success: true, days, items: popularItems(bills, 12) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

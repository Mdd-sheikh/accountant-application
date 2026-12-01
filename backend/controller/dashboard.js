import invoice from "../models/invoice.js";
import documentModel from "../models/document.js";
import { Expense } from "../models/expense.js";
import Purchase from "../models/purchase.js";
import { Customer } from "../models/customer.js";
import { Item } from "../models/item.js";
import { deriveStatus, balanceOf, round2, toNum } from "../utils/invoiceStatus.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Indian financial year: 1 April – 31 March
const startOfFY = (d) => new Date(d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1, 3, 1);

const resolveRange = (range, now) => {
  switch (range) {
    case "month": return { start: new Date(now.getFullYear(), now.getMonth(), 1), label: "This month" };
    case "30d": return { start: new Date(now.getTime() - 30 * 86400000), label: "Last 30 days" };
    case "all": return { start: null, label: "All time" };
    default: {
      const start = startOfFY(now);
      return { start, label: `FY ${start.getFullYear()}-${String(start.getFullYear() + 1).slice(2)}` };
    }
  }
};

const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const isCreditPayment = (p) => p.method === "Credit Note";

/**
 * GET /api/dashboard/summary?range=fy|month|30d|all
 * Everything the dashboard needs in one request, scoped to the logged-in user.
 */
export const getDashboardSummary = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const range = ["fy", "month", "30d", "all"].includes(req.query.range) ? req.query.range : "fy";
    const { start, label } = resolveRange(range, now);

    const [invoices, credits, expenses, purchases, customerCount, itemCount, quoteCount] = await Promise.all([
      invoice.find({ userId }).lean(),
      documentModel.find({ userId, type: { $in: ["creditnote", "salesreturn"] }, status: "issued" }).lean(),
      Expense.find({ userId }).lean(),
      Purchase.find({ userId }).lean(),
      Customer.countDocuments({ userId }),
      Item.countDocuments({ userId }),
      documentModel.countDocuments({ userId, type: "quotation", status: { $in: ["draft", "sent"] } }),
    ]);

    const dateOf = (x) => new Date(x.date || x.createdAt);
    const within = (x) => !start || dateOf(x) >= start;
    const sum = (arr, fn) => round2(arr.reduce((s, i) => s + toNum(fn(i)), 0));

    // cancelled invoices never count towards any figure
    const live = invoices
      .filter((i) => i.status !== "cancelled")
      .map((i) => {
        const creditApplied = sum(i.payments || [], (p) => (isCreditPayment(p) ? p.amount : 0));
        return {
          ...i,
          _d: dateOf(i),
          _status: deriveStatus(i, now),
          _balance: balanceOf(i),
          _cash: Math.max(0, round2(toNum(i.paidAmount) - creditApplied)),   // money actually received
        };
      });

    // bills from suppliers (cancelled ones never count)
    const bills = purchases
      .filter((p) => p.status !== "cancelled")
      .map((p) => ({ ...p, _d: dateOf(p), _balance: balanceOf(p), _status: deriveStatus(p, now) }));
    const billsIn = bills.filter(within);

    const inRange = live.filter(within);
    const creditsIn = credits.filter(within);
    const expensesIn = expenses.filter(within);

    // ---------- period totals ----------
    const period = {
      sales: sum(inRange, (i) => i.totalAmount),
      taxable: sum(inRange, (i) => i.subTotal),
      gst: sum(inRange, (i) => toNum(i.cgst) + toNum(i.sgst) + toNum(i.igst)),
      cgst: sum(inRange, (i) => i.cgst),
      sgst: sum(inRange, (i) => i.sgst),
      igst: sum(inRange, (i) => i.igst),
      invoices: inRange.length,
      received: sum(inRange, (i) => i._cash),
    };

    const creditTotals = {
      total: sum(creditsIn, (c) => c.totalAmount),
      taxable: sum(creditsIn, (c) => c.subTotal),
      gst: sum(creditsIn, (c) => toNum(c.cgst) + toNum(c.sgst) + toNum(c.igst)),
      count: creditsIn.length,
    };

    const expenseTotals = {
      total: sum(expensesIn, (e) => e.totalAmount),
      amount: sum(expensesIn, (e) => e.amount),
      inputGst: sum(expensesIn, (e) => e.gstAmount),
      count: expensesIn.length,
    };

    const purchaseTotals = {
      total: sum(billsIn, (p) => p.totalAmount),
      taxable: sum(billsIn, (p) => p.subTotal),
      inputGst: sum(billsIn, (p) => toNum(p.cgst) + toNum(p.sgst) + toNum(p.igst)),
      count: billsIn.length,
    };

    period.netSales = round2(period.sales - creditTotals.total);
    period.average = period.invoices ? round2(period.sales / period.invoices) : 0;
    period.collectionRate = period.netSales > 0 ? Math.min(100, Math.round((period.received / period.netSales) * 100)) : 0;

    // accountant view: profit before tax, and GST payable after credit notes and input credit
    const profit = round2((period.taxable - creditTotals.taxable) - purchaseTotals.taxable - expenseTotals.amount);
    const gstPayable = round2(period.gst - creditTotals.gst - expenseTotals.inputGst - purchaseTotals.inputGst);

    // ---------- receivables (all time, regardless of range) ----------
    const open = live.filter((i) => i._balance > 0);
    const overdue = open.filter((i) => i._status === "overdue");
    const receivables = {
      outstanding: sum(open, (i) => i._balance),
      outstandingCount: open.length,
      overdue: sum(overdue, (i) => i._balance),
      overdueCount: overdue.length,
    };

    // ---------- payables: what we still owe suppliers (all time) ----------
    const owed = bills.filter((p) => p._balance > 0);
    const payables = {
      outstanding: sum(owed, (p) => p._balance),
      outstandingCount: owed.length,
      overdue: sum(owed.filter((p) => p._status === "overdue"), (p) => p._balance),
      overdueCount: owed.filter((p) => p._status === "overdue").length,
    };

    // ---------- status breakdown (period) ----------
    const statuses = ["paid", "partial", "unpaid", "overdue"];
    const statusBreakdown = Object.fromEntries(statuses.map((s) => [s, { count: 0, amount: 0 }]));
    inRange.forEach((i) => {
      const bucket = statusBreakdown[i._status];
      if (bucket) {
        bucket.count += 1;
        bucket.amount = round2(bucket.amount + toNum(i.totalAmount));
      }
    });

    // ---------- last 12 months ----------
    const monthly = [];
    const index = {};
    for (let k = 11; k >= 0; k--) {
      const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
      const row = { key: monthKey(d), label: MONTHS[d.getMonth()], year: d.getFullYear(), sales: 0, gst: 0, count: 0, received: 0, expenses: 0, purchases: 0 };
      index[row.key] = row;
      monthly.push(row);
    }
    live.forEach((i) => {
      const row = index[monthKey(i._d)];
      if (row) {
        row.sales = round2(row.sales + toNum(i.totalAmount));
        row.gst = round2(row.gst + toNum(i.cgst) + toNum(i.sgst) + toNum(i.igst));
        row.count += 1;
      }
      (i.payments || []).filter((p) => !isCreditPayment(p)).forEach((p) => {
        const prow = index[monthKey(new Date(p.date))];
        if (prow) prow.received = round2(prow.received + toNum(p.amount));
      });
    });
    expenses.forEach((e) => {
      const row = index[monthKey(dateOf(e))];
      if (row) row.expenses = round2(row.expenses + toNum(e.totalAmount));
    });

    bills.forEach((p) => {
      const row = index[monthKey(p._d)];
      if (row) row.purchases = round2(row.purchases + toNum(p.totalAmount));
    });

    const thisMonth = monthly[11];
    const lastMonth = monthly[10];
    const growth = lastMonth.sales > 0
      ? Math.round(((thisMonth.sales - lastMonth.sales) / lastMonth.sales) * 100)
      : (thisMonth.sales > 0 ? 100 : 0);

    // ---------- top customers / items / expense categories (period) ----------
    const customerMap = new Map();
    const itemMap = new Map();
    inRange.forEach((i) => {
      const name = i.customer?.name || "Unknown";
      const key = String(i.customer?.customerId || name);
      const c = customerMap.get(key) || { name, total: 0, count: 0, outstanding: 0 };
      c.total = round2(c.total + toNum(i.totalAmount));
      c.count += 1;
      c.outstanding = round2(c.outstanding + i._balance);
      customerMap.set(key, c);

      (i.items || []).forEach((it) => {
        const row = itemMap.get(it.name) || { name: it.name, quantity: 0, revenue: 0 };
        row.quantity += toNum(it.quantity);
        row.revenue = round2(row.revenue + toNum(it.total));
        itemMap.set(it.name, row);
      });
    });

    const categoryMap = new Map();
    expensesIn.forEach((e) => {
      const key = e.category || "Other";
      categoryMap.set(key, round2((categoryMap.get(key) || 0) + toNum(e.totalAmount)));
    });

    const top = (map, field) => [...map.values()].sort((a, b) => b[field] - a[field]).slice(0, 5);

    // ---------- recent invoices & due soon ----------
    const recentInvoices = [...live]
      .sort((a, b) => b._d - a._d)
      .slice(0, 8)
      .map((i) => ({
        _id: i._id,
        invoiceNumber: i.invoiceNumber,
        customer: i.customer?.name || "-",
        date: i._d,
        dueDate: i.dueDate || null,
        totalAmount: i.totalAmount,
        balance: i._balance,
        status: i._status
      }));

    const dueSoon = open
      .filter((i) => i.dueDate)
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5)
      .map((i) => ({
        _id: i._id,
        invoiceNumber: i.invoiceNumber,
        customer: i.customer?.name || "-",
        dueDate: i.dueDate,
        balance: i._balance,
        status: i._status
      }));

    res.status(200).json({
      success: true,
      range,
      rangeLabel: label,
      counts: { customers: customerCount, items: itemCount, invoices: live.length, openQuotations: quoteCount },
      period,
      credits: creditTotals,
      expenses: { ...expenseTotals, byCategory: [...categoryMap.entries()].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total).slice(0, 5) },
      purchases: purchaseTotals,
      payables,
      profit,
      gstPayable,
      receivables,
      growth: { thisMonth: thisMonth.sales, lastMonth: lastMonth.sales, percent: growth },
      statusBreakdown,
      monthly,
      topCustomers: top(customerMap, "total"),
      topItems: top(itemMap, "revenue"),
      recentInvoices,
      dueSoon
    });
  } catch (error) {
    console.error("DASHBOARD ERROR 👉", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

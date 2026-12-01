// Builds the dashboard summary in the browser from the invoices already loaded.
// Used when the server has no /dashboard/summary endpoint yet (older deployment),
// so the dashboard still works instead of showing an error.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const n = (v) => Number(v) || 0;

const rangeStart = (range, now) => {
  if (range === "month") return new Date(now.getFullYear(), now.getMonth(), 1);
  if (range === "30d") return new Date(now.getTime() - 30 * 86400000);
  if (range === "all") return null;
  return new Date(now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1, 3, 1);
};

const LABELS = { month: "This month", "30d": "Last 30 days", all: "All time" };

const statusOf = (inv, now) => {
  if (inv.displayStatus) return inv.displayStatus;
  const total = n(inv.totalAmount), paid = n(inv.paidAmount);
  if (total > 0 && paid >= total) return "paid";
  if (inv.dueDate && new Date(inv.dueDate) < now) return "overdue";
  return paid > 0 ? "partial" : "unpaid";
};

export const buildLocalSummary = ({ invoices = [], customers = 0, items = 0, range = "fy" }) => {
  const now = new Date();
  const start = rangeStart(range, now);
  const fyLabel = start ? `FY ${start.getFullYear()}-${String(start.getFullYear() + 1).slice(2)}` : "";
  const dateOf = (x) => new Date(x.date || x.createdAt);
  const sum = (arr, fn) => r2(arr.reduce((s, i) => s + n(fn(i)), 0));

  const live = invoices
    .filter((i) => i.status !== "cancelled" && i.displayStatus !== "cancelled")
    .map((i) => {
      const credit = sum(i.payments || [], (p) => (p.method === "Credit Note" ? p.amount : 0));
      return {
        ...i,
        _d: dateOf(i),
        _status: statusOf(i, now),
        _balance: Math.max(0, r2(n(i.totalAmount) - n(i.paidAmount))),
        _cash: Math.max(0, r2(n(i.paidAmount) - credit)),
      };
    });
  const inRange = start ? live.filter((i) => i._d >= start) : live;

  const period = {
    sales: sum(inRange, (i) => i.totalAmount),
    taxable: sum(inRange, (i) => i.subTotal),
    gst: sum(inRange, (i) => n(i.cgst) + n(i.sgst) + n(i.igst)),
    cgst: sum(inRange, (i) => i.cgst),
    sgst: sum(inRange, (i) => i.sgst),
    igst: sum(inRange, (i) => i.igst),
    invoices: inRange.length,
    received: sum(inRange, (i) => i._cash),
  };
  period.netSales = period.sales;
  period.average = period.invoices ? r2(period.sales / period.invoices) : 0;
  period.collectionRate = period.sales ? Math.min(100, Math.round((period.received / period.sales) * 100)) : 0;

  const open = live.filter((i) => i._balance > 0);
  const overdue = open.filter((i) => i._status === "overdue");

  const breakdown = { paid: { count: 0, amount: 0 }, partial: { count: 0, amount: 0 }, unpaid: { count: 0, amount: 0 }, overdue: { count: 0, amount: 0 } };
  inRange.forEach((i) => {
    const b = breakdown[i._status];
    if (b) { b.count += 1; b.amount = r2(b.amount + n(i.totalAmount)); }
  });

  const monthly = [];
  const index = {};
  for (let k = 11; k >= 0; k--) {
    const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
    const row = { key: `${d.getFullYear()}-${d.getMonth()}`, label: MONTHS[d.getMonth()], year: d.getFullYear(), sales: 0, gst: 0, count: 0, received: 0, expenses: 0 };
    index[row.key] = row; monthly.push(row);
  }
  live.forEach((i) => {
    const row = index[`${i._d.getFullYear()}-${i._d.getMonth()}`];
    if (row) { row.sales = r2(row.sales + n(i.totalAmount)); row.gst = r2(row.gst + n(i.cgst) + n(i.sgst) + n(i.igst)); row.count += 1; }
    (i.payments || []).filter((p) => p.method !== "Credit Note").forEach((p) => {
      const d = new Date(p.date);
      const prow = index[`${d.getFullYear()}-${d.getMonth()}`];
      if (prow) prow.received = r2(prow.received + n(p.amount));
    });
  });
  const thisMonth = monthly[11], lastMonth = monthly[10];
  const percent = lastMonth.sales > 0 ? Math.round(((thisMonth.sales - lastMonth.sales) / lastMonth.sales) * 100) : (thisMonth.sales > 0 ? 100 : 0);

  const cm = new Map(), im = new Map();
  inRange.forEach((i) => {
    const name = i.customer?.name || "Unknown";
    const key = String(i.customer?.customerId || name);
    const c = cm.get(key) || { name, total: 0, count: 0, outstanding: 0 };
    c.total = r2(c.total + n(i.totalAmount)); c.count += 1; c.outstanding = r2(c.outstanding + i._balance);
    cm.set(key, c);
    (i.items || []).forEach((it) => {
      const row = im.get(it.name) || { name: it.name, quantity: 0, revenue: 0 };
      row.quantity += n(it.quantity); row.revenue = r2(row.revenue + n(it.total));
      im.set(it.name, row);
    });
  });
  const top = (m, f) => [...m.values()].sort((a, b) => b[f] - a[f]).slice(0, 5);

  return {
    success: true,
    local: true,
    range,
    rangeLabel: range === "fy" ? fyLabel : LABELS[range],
    counts: { customers, items, invoices: live.length, openQuotations: 0 },
    period,
    credits: { total: 0, taxable: 0, gst: 0, count: 0 },
    expenses: { total: 0, amount: 0, inputGst: 0, count: 0, byCategory: [] },
    profit: period.taxable,
    gstPayable: period.gst,
    receivables: {
      outstanding: sum(open, (i) => i._balance), outstandingCount: open.length,
      overdue: sum(overdue, (i) => i._balance), overdueCount: overdue.length,
    },
    growth: { thisMonth: thisMonth.sales, lastMonth: lastMonth.sales, percent },
    statusBreakdown: breakdown,
    monthly,
    topCustomers: top(cm, "total"),
    topItems: top(im, "revenue"),
    recentInvoices: [...live].sort((a, b) => b._d - a._d).slice(0, 8).map((i) => ({
      _id: i._id, invoiceNumber: i.invoiceNumber, customer: i.customer?.name || "-", date: i._d,
      dueDate: i.dueDate || null, totalAmount: i.totalAmount, balance: i._balance, status: i._status,
    })),
    dueSoon: open.filter((i) => i.dueDate).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)).slice(0, 5).map((i) => ({
      _id: i._id, invoiceNumber: i.invoiceNumber, customer: i.customer?.name || "-", dueDate: i.dueDate, balance: i._balance, status: i._status,
    })),
  };
};

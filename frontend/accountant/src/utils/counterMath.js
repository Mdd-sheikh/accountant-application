// Counter billing maths. Pure functions, so they can be tested on their own.
// The numbers here follow the server exactly (each line's GST is rounded to the paisa, the extra charge is added after tax),
// so the total on the counter always matches the invoice that gets saved.

export const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
export const round2 = (n) => Math.round((num(n) + Number.EPSILON) * 100) / 100;

/**
 * A bill-level discount, spread over the lines so each line carries its own share (the server stores a discount per line,
 * in rupees, taken off before GST). `mode` is "amount" or "percent". The last line takes the rounding left over,
 * so the shares always add up to exactly the discount.
 */
export const spreadDiscount = (cart, mode, value) => {
  const lineGross = cart.map((l) => round2(num(l.qty) * num(l.price)));
  const gross = round2(lineGross.reduce((s, g) => s + g, 0));
  let want = mode === "percent" ? (gross * Math.min(100, Math.max(0, num(value)))) / 100 : Math.max(0, num(value));
  want = round2(Math.min(want, gross));                          // never more than the bill itself
  if (gross <= 0 || want <= 0) return { discount: 0, perLine: cart.map(() => 0), gross };

  let used = 0;
  const lastWithValue = lineGross.reduce((last, g, i) => (g > 0 ? i : last), -1);
  const perLine = lineGross.map((g, i) => {
    if (g <= 0) return 0;
    const share = i === lastWithValue ? round2(want - used) : round2((want * g) / gross);
    used = round2(used + share);
    return Math.min(share, g);
  });
  return { discount: round2(perLine.reduce((s, d) => s + d, 0)), perLine, gross };
};

/** Everything the counter shows for the current bill. */
export const counterTotals = (cart, { mode = "amount", value = "" } = {}, charge = "") => {
  const { discount, perLine, gross } = spreadDiscount(cart, mode, value);
  let taxable = 0, tax = 0;
  const lines = cart.map((l, i) => {
    const t = round2(num(l.qty) * num(l.price) - perLine[i]);
    const g = round2((t * num(l.gstRate)) / 100);
    taxable += t; tax += g;
    return { taxable: t, tax: g, total: round2(t + g), discount: perLine[i] };
  });
  taxable = round2(taxable); tax = round2(tax);
  const extra = Math.max(0, round2(charge));
  return {
    gross, discount, taxable, tax, charge: extra,
    total: round2(taxable + tax + extra),
    count: cart.reduce((s, l) => s + num(l.qty), 0),
    lines, perLine,
  };
};

/**
 * How a bill is paid. `method` is Cash, UPI, Card or Split. Money taken at the counter is recorded straight away;
 * what is left to collect (always the case for UPI) is paid through the QR code on the next screen.
 * Returns the payments to send and the label for the bill.
 */
export const paymentPlan = (method, total, { cash = "", card = "", tendered = "" } = {}) => {
  const t = round2(total);
  if (method === "UPI") return { payments: [], label: "UPI", received: 0 };
  if (method === "Card") return { payments: t > 0 ? [{ method: "Card", amount: t }] : [], label: "Card", received: t };
  if (method === "Split") {
    const c = Math.min(Math.max(0, round2(cash)), t);
    const k = Math.min(Math.max(0, round2(card)), round2(t - c));
    const payments = [];
    if (c > 0) payments.push({ method: "Cash", amount: c });
    if (k > 0) payments.push({ method: "Card", amount: k });
    return { payments, label: "Split", received: round2(c + k), toQr: round2(t - c - k) };
  }
  return { payments: t > 0 ? [{ method: "Cash", amount: t }] : [], label: "Cash", received: t, tendered: round2(tendered) };
};

/** Cash change to give back. */
export const changeFor = (total, tendered) => (tendered === "" ? 0 : round2(num(tendered) - num(total)));

// ------------------------------------------------------------ held bills

/** One parked bill, as it is stored. */
export const makeHeld = (state, totals) => ({
  id: Math.random().toString(36).slice(2),
  at: Date.now(),
  total: totals.total,
  count: totals.count,
  ...state,
});

// ------------------------------------------------------------ day report (used when the server is older)

const IST = 5.5 * 60 * 60 * 1000;
const istHour = (t) => new Date(new Date(t).getTime() + IST).getUTCHours();
export const istDate = (t = Date.now()) => new Date(new Date(t).getTime() + IST).toISOString().slice(0, 10);

const METHODS = ["Cash", "UPI", "Card", "Bank", "Cheque", "Other"];
const cleanMethod = (m) => { const w = String(m || "").trim().toLowerCase(); return METHODS.find((x) => x.toLowerCase() === w) || (w ? "Other" : "Cash"); };

/** The same report the server builds, worked out from bills already in the browser. */
export const buildCounterSummary = (bills = [], { date = "" } = {}) => {
  const active = bills.filter((b) => b.status !== "cancelled");
  const cancelled = bills.length - active.length;
  let gross = 0, discount = 0, subTotal = 0, cgst = 0, sgst = 0, igst = 0, charges = 0, total = 0, collected = 0, units = 0;
  const method = new Map(), hours = new Map(), sold = new Map();

  for (const b of active) {
    const t = round2(b.totalAmount), paid = round2(b.paidAmount);
    total += t; collected += paid;
    subTotal += num(b.subTotal); cgst += num(b.cgst); sgst += num(b.sgst); igst += num(b.igst); charges += num(b.additionalCharges);
    for (const l of b.items || []) {
      const qty = num(l.quantity);
      gross += qty * num(l.price); discount += num(l.discount); units += qty;
      const key = String(l.name || "").trim().toLowerCase();
      if (!key) continue;
      const row = sold.get(key) || { name: String(l.name).trim(), qty: 0, amount: 0 };
      row.qty += qty; row.amount += num(l.total) || num(l.taxable);
      sold.set(key, row);
    }
    for (const p of b.payments || []) {
      const m = cleanMethod(p.method);
      const row = method.get(m) || { method: m, amount: 0, count: 0 };
      row.amount += num(p.amount); row.count += 1;
      method.set(m, row);
    }
    const h = istHour(b.createdAt || b.date);
    const hr = hours.get(h) || { hour: h, bills: 0, amount: 0 };
    hr.bills += 1; hr.amount += t;
    hours.set(h, hr);
  }
  const times = active.map((b) => new Date(b.createdAt || b.date).getTime()).filter(Number.isFinite);
  return {
    date, bills: active.length, cancelled, units: round2(units), gross: round2(gross), discount: round2(discount), subTotal: round2(subTotal),
    tax: { cgst: round2(cgst), sgst: round2(sgst), igst: round2(igst), total: round2(cgst + sgst + igst) },
    charges: round2(charges), total: round2(total), collected: round2(collected), pending: round2(Math.max(0, total - collected)),
    average: active.length ? round2(total / active.length) : 0,
    byMethod: [...method.values()].map((r) => ({ ...r, amount: round2(r.amount) })).sort((a, b) => b.amount - a.amount),
    byHour: [...hours.values()].map((r) => ({ ...r, amount: round2(r.amount) })).sort((a, b) => a.hour - b.hour),
    topItems: [...sold.values()].map((r) => ({ ...r, qty: round2(r.qty), amount: round2(r.amount) })).sort((a, b) => b.qty - a.qty || b.amount - a.amount).slice(0, 8),
    firstBillAt: times.length ? new Date(Math.min(...times)).toISOString() : null,
    lastBillAt: times.length ? new Date(Math.max(...times)).toISOString() : null,
  };
};

/** The items that sold the most, from bills already in the browser. */
export const popularFrom = (bills = [], limit = 12) => {
  const sold = new Map();
  for (const b of bills) {
    if (b.status === "cancelled") continue;
    for (const l of b.items || []) {
      const key = String(l.name || "").trim().toLowerCase();
      if (!key) continue;
      const row = sold.get(key) || { name: String(l.name).trim(), qty: 0, bills: 0 };
      row.qty += num(l.quantity); row.bills += 1;
      sold.set(key, row);
    }
  }
  return [...sold.values()].map((r) => ({ ...r, qty: round2(r.qty) })).sort((a, b) => b.qty - a.qty || b.bills - a.bills).slice(0, limit);
};

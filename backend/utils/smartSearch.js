// Natural-language invoice search: "unpaid invoices from Sharma over ₹10,000 last month".
//
// parseQuery() turns the sentence into a small structured spec. buildFilter() turns that spec into a
// MongoDB filter using only whitelisted fields — nothing the user types is ever run as a query.

const DAY = 86400000;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_LONG = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => new Date(startOfDay(d).getTime() + n * DAY);
const fmt = (d) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

const UNIT = { k: 1e3, l: 1e5, lac: 1e5, lacs: 1e5, lakh: 1e5, lakhs: 1e5, cr: 1e7, crore: 1e7, crores: 1e7 };
const NUM = "(\\d[\\d,]*(?:\\.\\d+)?)\\s*(k|lacs?|lakhs?|crores?|cr|l)?\\b";
const money = (n, u) => Math.round(parseFloat(String(n).replace(/,/g, "")) * (UNIT[u] || 1) * 100) / 100;

const weekStart = (d) => { const x = startOfDay(d); const dow = (x.getDay() + 6) % 7; return addDays(x, -dow); };       // Monday

/** Remove the first match of `re` from `w` and return [match, newW]. */
const take = (w, re) => {
  const m = w.match(re);
  if (!m) return [null, w];
  return [m, `${w.slice(0, m.index)} ${w.slice(m.index + m[0].length)}`];
};

const STOP = new Set(("show me all list find get give the a an of with that are is were was which have has had for from to by in on at and or " +
  "invoice invoices bill bills sale sales customer customers client clients party parties named called whose where my please any every " +
  "amount amounts total worth value than what who when how many much do does did we i me got there it this these those show").split(" "));

export const parseQuery = (input, now = new Date()) => {
  let w = ` ${String(input || "").toLowerCase().slice(0, 200).replace(/\b(rs\.?|inr)\b|₹/g, " ")} `.replace(/\s+/g, " ");
  const spec = { status: null, minAmount: null, maxAmount: null, from: null, to: null, dateField: "date", text: "", sort: "newest", limit: 100, chips: [] };
  let m;

  // an invoice number like INV/2026/0012 must not be mistaken for a year or an amount
  const numberTokens = [];
  while (((m = w.match(/\b[a-z]{1,8}[\/-]\d[\w\/-]*/)))) { numberTokens.push(m[0].trim()); w = `${w.slice(0, m.index)} ${w.slice(m.index + m[0].length)}`; }

  // ---- amounts ----
  [m, w] = take(w, new RegExp(`between ${NUM} (?:and|to|&) ${NUM}`));
  if (m) {
    const a = money(m[1], m[2]), b = money(m[3], m[4]);
    spec.minAmount = Math.min(a, b); spec.maxAmount = Math.max(a, b);
  }
  [m, w] = take(w, new RegExp(`(?:over|above|more than|greater than|exceeding|at least|minimum|min|>=|>) ?${NUM}`));
  if (m) spec.minAmount = money(m[1], m[2]);
  [m, w] = take(w, new RegExp(`(?:under|below|less than|lower than|up ?to|at most|maximum|max|<=|<) ?${NUM}`));
  if (m) spec.maxAmount = money(m[1], m[2]);

  // ---- dates ----
  const today = startOfDay(now);
  const period = (from, to, label) => { spec.from = from; spec.to = to; spec.chips.push(label); };
  let dateMatch = null;

  const tryDate = (re, build) => {
    if (dateMatch) return;
    const [mm, rest] = take(w, re);
    if (!mm) return;
    dateMatch = { text: mm[0], index: mm.index, before: w.slice(Math.max(0, mm.index - 14), mm.index) };
    w = rest;
    build(mm);
  };

  tryDate(/\blast (\d{1,3}) days?\b|\bpast (\d{1,3}) days?\b/, (mm) => { const n = Number(mm[1] || mm[2]); period(addDays(today, -n + 1), addDays(today, 1), `last ${n} days`); });
  tryDate(/\bnext (\d{1,3}) days?\b|\bin (\d{1,3}) days?\b|\bwithin (\d{1,3}) days?\b/, (mm) => { const n = Number(mm[1] || mm[2] || mm[3]); period(today, addDays(today, n + 1), `next ${n} days`); });
  tryDate(/\btoday\b/, () => period(today, addDays(today, 1), "today"));
  tryDate(/\byesterday\b/, () => period(addDays(today, -1), today, "yesterday"));
  tryDate(/\btomorrow\b/, () => period(addDays(today, 1), addDays(today, 2), "tomorrow"));
  tryDate(/\bthis week\b/, () => period(weekStart(today), addDays(weekStart(today), 7), "this week"));
  tryDate(/\blast week\b/, () => period(addDays(weekStart(today), -7), weekStart(today), "last week"));
  tryDate(/\bnext week\b/, () => period(addDays(weekStart(today), 7), addDays(weekStart(today), 14), "next week"));
  tryDate(/\bthis month\b/, () => period(new Date(today.getFullYear(), today.getMonth(), 1), new Date(today.getFullYear(), today.getMonth() + 1, 1), "this month"));
  tryDate(/\blast month\b/, () => period(new Date(today.getFullYear(), today.getMonth() - 1, 1), new Date(today.getFullYear(), today.getMonth(), 1), "last month"));
  tryDate(/\bnext month\b/, () => period(new Date(today.getFullYear(), today.getMonth() + 1, 1), new Date(today.getFullYear(), today.getMonth() + 2, 1), "next month"));
  tryDate(/\bthis (?:financial year|fy|year)\b/, (mm) => {
    const fy = /financial|fy/.test(mm[0]);
    const y = fy ? (today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1) : today.getFullYear();
    const from = new Date(y, fy ? 3 : 0, 1);
    period(from, new Date(from.getFullYear() + 1, from.getMonth(), 1), fy ? "this financial year" : "this year");
  });
  tryDate(/\blast year\b/, () => period(new Date(today.getFullYear() - 1, 0, 1), new Date(today.getFullYear(), 0, 1), "last year"));
  tryDate(new RegExp(`\\b(${MONTH_LONG.join("|")}|${MONTHS.filter((x) => x !== "may").join("|")})\\b(?: (20\\d\\d))?`), (mm) => {
    let idx = MONTH_LONG.indexOf(mm[1]); if (idx < 0) idx = MONTHS.indexOf(mm[1].slice(0, 3));
    const year = mm[2] ? Number(mm[2]) : (idx > today.getMonth() ? today.getFullYear() - 1 : today.getFullYear());
    period(new Date(year, idx, 1), new Date(year, idx + 1, 1), `${MONTH_LONG[idx][0].toUpperCase()}${MONTH_LONG[idx].slice(1)} ${year}`);
  });
  tryDate(/\b(?:in |of |during )?(20\d\d)\b/, (mm) => period(new Date(Number(mm[1]), 0, 1), new Date(Number(mm[1]) + 1, 0, 1), mm[1]));

  // "due this week" / "due in 5 days" filters the due date, not the invoice date
  let dueWord = false;
  if (dateMatch && /\bdue (?:on |in |by |before |this |next |within )?$|\bdue $/.test(dateMatch.before.replace(/\s+/g, " ") + " ")) dueWord = true;
  if (dateMatch && /\bdue\b/.test(dateMatch.before)) dueWord = true;
  if (dueWord) { spec.dateField = "dueDate"; w = w.replace(/\bdue\b/, " "); spec.chips = spec.chips.map((c) => `due ${c}`); }
  [m, w] = take(w, /\bbefore (\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})\b/);
  if (m) { const y = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]); spec.to = new Date(y, Number(m[2]) - 1, Number(m[1])); spec.chips.push(`before ${fmt(spec.to)}`); }

  // ---- status ----
  const status = (re, value, label) => { if (spec.status) return; const [mm, rest] = take(w, re); if (mm) { spec.status = value; spec.chips.unshift(label); w = rest; } };
  status(/\b(?:overdue|past due|late|delayed|defaulted|defaulters?)\b/, "overdue", "Overdue");
  status(/\b(?:cancell?ed|void(?:ed)?)\b/, "cancelled", "Cancelled");
  status(/\b(?:partial(?:ly)?(?: paid)?|part[- ]paid)\b/, "partial", "Partly paid");
  status(/\b(?:unpaid|not paid|pending|outstanding|due|open|unsettled|owed|owing|receivables?)\b/, "unpaid", "Unpaid");
  status(/\b(?:paid|received|cleared|settled|collected)\b/, "paid", "Paid");

  // ---- sorting / limit ----
  if (/\b(?:biggest|largest|highest|most expensive)\b/.test(w)) { spec.sort = "biggest"; w = w.replace(/\b(?:biggest|largest|highest|most expensive)\b/, " "); }
  else if (/\b(?:smallest|lowest|cheapest)\b/.test(w)) { spec.sort = "smallest"; w = w.replace(/\b(?:smallest|lowest|cheapest)\b/, " "); }
  else if (/\b(?:oldest|earliest)\b/.test(w)) { spec.sort = "oldest"; w = w.replace(/\b(?:oldest|earliest)\b/, " "); }
  [m, w] = take(w, /\b(?:top|first|latest|last|recent) (\d{1,3})\b/);
  if (m) spec.limit = Math.min(100, Math.max(1, Number(m[1])));

  // ---- whatever is left is a name or a number to look for ----
  const leftovers = w.replace(/[^\p{L}\p{N}\-\/&. ]/gu, " ").split(/\s+/).filter((t) => t && !STOP.has(t.replace(/\.$/, "")));
  spec.text = [...numberTokens, ...leftovers].join(" ").trim().slice(0, 60);

  // chips shown to the user, in reading order
  const chips = [];
  if (spec.status) chips.push(spec.chips.find((c) => ["Overdue", "Cancelled", "Partly paid", "Unpaid", "Paid"].includes(c)));
  if (spec.text) chips.push(`matching “${spec.text}”`);
  if (spec.minAmount != null && spec.maxAmount != null) chips.push(`${inr(spec.minAmount)} – ${inr(spec.maxAmount)}`);
  else if (spec.minAmount != null) chips.push(`over ${inr(spec.minAmount)}`);
  else if (spec.maxAmount != null) chips.push(`under ${inr(spec.maxAmount)}`);
  spec.chips.filter((c) => !["Overdue", "Cancelled", "Partly paid", "Unpaid", "Paid"].includes(c)).forEach((c) => chips.push(c));
  spec.chips = chips.filter(Boolean);
  return spec;
};

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** MongoDB filter from a parsed spec — whitelisted fields only. */
export const buildFilter = (spec, userId, now = new Date()) => {
  const and = [{ userId }];

  if (spec.status === "cancelled") and.push({ status: "cancelled" });
  else {
    and.push({ status: { $ne: "cancelled" } });
    if (spec.status === "paid") and.push({ $expr: { $and: [{ $gt: ["$totalAmount", 0] }, { $gte: ["$paidAmount", "$totalAmount"] }] } });
    if (spec.status === "unpaid" || spec.status === "overdue") and.push({ $expr: { $lt: [{ $ifNull: ["$paidAmount", 0] }, "$totalAmount"] } });
    if (spec.status === "overdue") and.push({ dueDate: { $lt: now } });
    if (spec.status === "partial") and.push({ $expr: { $and: [{ $gt: ["$paidAmount", 0] }, { $lt: ["$paidAmount", "$totalAmount"] }] } });
  }

  const amount = {};
  if (spec.minAmount != null) amount.$gte = spec.minAmount;
  if (spec.maxAmount != null) amount.$lte = spec.maxAmount;
  if (Object.keys(amount).length) and.push({ totalAmount: amount });

  const range = {};
  if (spec.from) range.$gte = spec.from;
  if (spec.to) range.$lt = spec.to;
  if (Object.keys(range).length) and.push({ [spec.dateField === "dueDate" ? "dueDate" : "date"]: range });

  if (spec.text) {
    // every word must appear somewhere (customer, number or an item), so "sharma traders" narrows down
    for (const word of spec.text.split(" ").slice(0, 5)) {
      const re = new RegExp(esc(word), "i");
      and.push({ $or: [{ "customer.name": re }, { invoiceNumber: re }, { "items.name": re }, { "customer.phone": re }] });
    }
  }
  return { $and: and };
};

export const sortFor = (spec) => ({ newest: { date: -1, createdAt: -1 }, oldest: { date: 1 }, biggest: { totalAmount: -1 }, smallest: { totalAmount: 1 } }[spec.sort] || { date: -1 });

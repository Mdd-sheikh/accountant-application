// ESC/POS: the command language almost every thermal receipt printer understands (Epson, TVS, Posiflex, Rongta, Xprinter ...).
// This file only builds the bytes. Sending them to a printer is in posPrinter.js.

const ESC = 0x1b, GS = 0x1d, LF = 0x0a;

/** Characters per line on a till roll, in the printer's normal font. */
export const COLS = { "58mm": 32, "80mm": 48 };
export const colsFor = (paper) => COLS[paper] || COLS["80mm"];

/** Printers speak a 128-character code page, not Unicode: ₹ becomes "Rs.", accents are dropped, anything else becomes "?". */
export const ascii = (s) => String(s ?? "")
  .replace(/₹/g, "Rs.")
  .replace(/[–—−]/g, "-")
  .replace(/[·•]/g, "|")
  .replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
  .normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^\x20-\x7e]/g, "?");

const money = (n) => `Rs.${(Number(n) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const when = (t) => new Date(t).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/** Break a long text into lines no wider than `width`, at spaces where possible. */
export const wrap = (text, width) => {
  const out = [];
  for (const para of ascii(text).split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      let w = word;
      while (w.length > width) {                                  // a word longer than a whole line is cut
        if (line) { out.push(line); line = ""; }
        out.push(w.slice(0, width)); w = w.slice(width);
      }
      if (!line) line = w;
      else if (line.length + 1 + w.length <= width) line += ` ${w}`;
      else { out.push(line); line = w; }
    }
    out.push(line);
  }
  return out;
};

export class Esc {
  constructor(paper = "80mm") { this.cols = colsFor(paper); this.b = []; this.init(); }
  raw(...bytes) { this.b.push(...bytes); return this; }
  init() { return this.raw(ESC, 0x40); }                                          // reset the printer
  align(where) { return this.raw(ESC, 0x61, { left: 0, center: 1, right: 2 }[where] ?? 0); }
  bold(on) { return this.raw(ESC, 0x45, on ? 1 : 0); }
  size(w = 1, h = 1) { return this.raw(GS, 0x21, ((Math.min(8, w) - 1) << 4) | (Math.min(8, h) - 1)); }
  text(s) { for (const ch of ascii(s)) this.b.push(ch.charCodeAt(0)); return this; }
  nl(n = 1) { for (let i = 0; i < n; i++) this.b.push(LF); return this; }
  /** one line of text; if it is wider than the paper it continues on the next line, keeping its indent */
  line(s = "") {
    const t = ascii(s);
    if (t.length <= this.cols) return this.text(t).nl();
    const lead = t.match(/^ */)[0];
    wrap(t.trimStart(), this.cols - lead.length).forEach((l) => this.text(lead + l).nl());
    return this;
  }
  /** text on the left and text on the right of the same line (the right side stays on the first line when the left wraps) */
  row(left, right = "") {
    const r = ascii(right);
    const lines = wrap(left, Math.max(8, this.cols - r.length - 1));
    lines.forEach((l, i) => this.line(i === 0 ? l + " ".repeat(Math.max(1, this.cols - l.length - r.length)) + r : l));
    return this;
  }
  hr(ch = "-") { return this.line(ch.repeat(this.cols)); }
  feed(n = 3) { return this.raw(ESC, 0x64, n); }                                   // paper forward n lines
  cut() { return this.raw(GS, 0x56, 0x42, 0x03); }                                 // feed a little, then partial cut
  drawer() { return this.raw(ESC, 0x70, 0x00, 0x19, 0xfa); }                       // pulse the cash drawer connected to the printer
  bytes() { return Uint8Array.from(this.b); }
}

/** Just the "open the cash drawer" command. */
export const drawerBytes = () => new Esc().drawer().bytes();

/** A till receipt for one bill (an invoice as saved by the server). */
export const receiptBytes = (bill, { paper = "80mm", drawer = false } = {}) => {
  const e = new Esc(paper);
  const c = bill.company || {};
  e.align("center").bold(true).size(1, 2).line(c.name || "Receipt").size(1, 1).bold(false);
  wrap(c.address || "", e.cols).filter(Boolean).forEach((l) => e.line(l));
  if (c.companyMobileNo) e.line(`Ph ${c.companyMobileNo}`);
  if (c.gst) e.line(`GSTIN ${c.gst}`);
  e.align("left").hr();
  e.row(`Bill ${bill.invoiceNumber}`, when(bill.createdAt || bill.date));
  e.row("Customer", bill.customer?.name || "Walk-in customer");
  if (bill.customer?.phone) e.row("Phone", bill.customer.phone);
  if (bill.Remark && String(bill.Remark).includes("·")) e.line(String(bill.Remark).split("·").slice(1).join("·").trim());
  e.hr();

  for (const l of bill.items || []) {
    e.row(l.name, money(l.total ?? num(l.taxable) + num(l.taxAmount)));
    e.line(`  ${num(l.quantity)} x ${money(l.price)}${l.gstRate ? ` GST ${num(l.gstRate)}%` : ""}${num(l.discount) ? ` off ${money(l.discount)}` : ""}`);
  }
  e.hr();
  const off = (bill.items || []).reduce((s, l) => s + num(l.discount), 0);
  e.row("Items", money(bill.subTotal));
  if (off) e.row("Discount given", money(off));
  [["CGST", bill.cgst], ["SGST", bill.sgst], ["IGST", bill.igst]].filter(([, v]) => num(v) > 0).forEach(([k, v]) => e.row(k, money(v)));
  if (num(bill.additionalCharges)) e.row("Charges", money(bill.additionalCharges));
  e.bold(true).size(1, 2).row("TOTAL", money(bill.totalAmount)).size(1, 1).bold(false);
  for (const p of bill.payments || []) e.row(`Paid - ${p.method}`, money(p.amount));
  const due = Math.max(0, Math.round((num(bill.totalAmount) - num(bill.paidAmount)) * 100) / 100);
  e.bold(true).row(due > 0 ? "To pay" : "PAID", due > 0 ? money(due) : "").bold(false);
  e.hr().align("center").line("Thank you! Visit again.").align("left");
  e.feed(4).cut();
  if (drawer) e.drawer();
  return e.bytes();
};

/** The day report as a till printout. */
export const reportBytes = (s, { company = "", paper = "80mm" } = {}) => {
  const e = new Esc(paper);
  e.align("center").bold(true).size(1, 2).line(company || "Counter").size(1, 1).line("DAY REPORT").bold(false).line(s.date).align("left").hr();
  e.row("Bills", String(s.bills));
  if (s.cancelled) e.row("Cancelled", String(s.cancelled));
  e.row("Items sold", String(s.units)).row("Gross", money(s.gross));
  if (s.discount) e.row("Discounts", `-${money(s.discount)}`);
  e.row("Taxable", money(s.subTotal)).row("CGST", money(s.tax?.cgst)).row("SGST", money(s.tax?.sgst));
  if (num(s.tax?.igst)) e.row("IGST", money(s.tax.igst));
  if (num(s.charges)) e.row("Charges", money(s.charges));
  e.bold(true).size(1, 2).row("SALES", money(s.total)).size(1, 1).bold(false).row("Average bill", money(s.average)).hr();
  e.bold(true).line(`Collected ${money(s.collected)}`).bold(false);
  (s.byMethod || []).forEach((m) => e.row(m.method, money(m.amount)));
  if (num(s.pending)) e.bold(true).row("Still to collect", money(s.pending)).bold(false);
  if ((s.topItems || []).length) { e.hr().bold(true).line("Top items").bold(false); s.topItems.slice(0, 5).forEach((i) => e.row(`${i.name} x ${i.qty}`, money(i.amount))); }
  e.hr().align("center").line(`Printed ${when(Date.now())}`).feed(4).cut();
  return e.bytes();
};

/** A short page to prove the printer works. */
export const testBytes = ({ paper = "80mm", printer = "", drawer = false } = {}) => {
  const e = new Esc(paper);
  e.align("center").bold(true).size(2, 2).line("Bookwisely").size(1, 1).bold(false).line("Test print").hr();
  e.align("left").line(`Printer: ${printer || "connected"}`).line(`Paper: ${paper} (${e.cols} characters)`).line(`Time: ${when(Date.now())}`).hr();
  e.row("Left", "Right").row("Masala Chai x 2", money(42)).row("TOTAL", money(42)).hr();
  e.align("center").line("If you can read this, the printer is ready.").feed(4).cut();
  if (drawer) e.drawer();
  return e.bytes();
};

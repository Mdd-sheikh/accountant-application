// Printing for the counter: a till receipt (80 mm or 58 mm paper) and the day report.
// Both build a small page and print it from a hidden frame, so nothing pops up and the app stays where it is.

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const inr = (n) => `₹${(Number(n) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const time = (t) => new Date(t).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

const page = (width, body) => {
  const small = width === "58mm";
  return `<!doctype html><html><head><meta charset="utf-8"><title>Print</title><style>
@page { size: ${width} auto; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; width: ${width}; padding: 6px ${small ? 6 : 10}px 14px; color: #000; font: ${small ? 11 : 12.5}px/1.4 "Courier New", ui-monospace, monospace; }
h1 { margin: 0; font-size: ${small ? 14 : 16}px; text-align: center; text-transform: uppercase; }
.c { text-align: center; } .r { text-align: right; } .b { font-weight: 700; } .m { color: #333; font-size: ${small ? 10 : 11}px; }
hr { border: 0; border-top: 1px dashed #000; margin: 6px 0; }
table { width: 100%; border-collapse: collapse; }
td { padding: 1px 0; vertical-align: top; } td:last-child { text-align: right; white-space: nowrap; padding-left: 6px; }
.big { font-size: ${small ? 14 : 16}px; font-weight: 700; }
</style></head><body>${body}</body></html>`;
};

/** A till receipt for one counter bill (an invoice as saved by the server). */
export const receiptHTML = (bill, { width = "80mm" } = {}) => {
  const c = bill.company || {};
  const lines = (bill.items || []).map((l) => {
    const qty = num(l.quantity), price = num(l.price), off = num(l.discount);
    return `<tr><td>${esc(l.name)}<br><span class="m">${qty} x ${inr(price)}${l.gstRate ? ` · GST ${num(l.gstRate)}%` : ""}${off ? ` · off ${inr(off)}` : ""}</span></td><td>${inr(l.total ?? (num(l.taxable) + num(l.taxAmount)))}</td></tr>`;
  }).join("");

  const tax = [["CGST", bill.cgst], ["SGST", bill.sgst], ["IGST", bill.igst]].filter(([, v]) => num(v) > 0)
    .map(([k, v]) => `<tr><td>${k}</td><td>${inr(v)}</td></tr>`).join("");
  const discount = (bill.items || []).reduce((s, l) => s + num(l.discount), 0);
  const paid = num(bill.paidAmount), total = num(bill.totalAmount), due = Math.max(0, Math.round((total - paid) * 100) / 100);
  const pays = (bill.payments || []).map((p) => `<tr><td>Paid · ${esc(p.method)}</td><td>${inr(p.amount)}</td></tr>`).join("");

  return page(width, `
    <h1>${esc(c.name || "Receipt")}</h1>
    <div class="c m">${esc(c.address || "")}${c.companyMobileNo ? `<br>Ph ${esc(c.companyMobileNo)}` : ""}${c.gst ? `<br>GSTIN ${esc(c.gst)}` : ""}</div>
    <hr>
    <table><tr><td>Bill ${esc(bill.invoiceNumber)}</td><td>${esc(time(bill.createdAt || bill.date))}</td></tr>
    <tr><td>Customer</td><td>${esc(bill.customer?.name || "Walk-in customer")}</td></tr>
    ${bill.customer?.phone ? `<tr><td>Phone</td><td>${esc(bill.customer.phone)}</td></tr>` : ""}
    ${bill.Remark && bill.Remark.includes("·") ? `<tr><td>${esc(String(bill.Remark).split("·").slice(1).join("·").trim())}</td><td></td></tr>` : ""}</table>
    <hr>
    <table>${lines}</table>
    <hr>
    <table>
      <tr><td>Items</td><td>${inr(bill.subTotal)}</td></tr>
      ${discount ? `<tr><td>Discount given</td><td>${inr(discount)}</td></tr>` : ""}
      ${tax}
      ${num(bill.additionalCharges) ? `<tr><td>Charges</td><td>${inr(bill.additionalCharges)}</td></tr>` : ""}
      <tr class="big"><td>TOTAL</td><td>${inr(total)}</td></tr>
      ${pays}
      ${due > 0 ? `<tr class="b"><td>To pay</td><td>${inr(due)}</td></tr>` : `<tr class="b"><td>PAID</td><td></td></tr>`}
    </table>
    <hr>
    <div class="c">Thank you! Visit again.</div>`);
};

/** The day report as a till printout. */
export const reportHTML = (s, { company = "", width = "80mm" } = {}) => {
  const row = (k, v) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`;
  const hours = (s.byHour || []).map((h) => row(`${String(h.hour).padStart(2, "0")}:00  (${h.bills})`, inr(h.amount))).join("");
  const methods = (s.byMethod || []).map((m) => row(m.method, inr(m.amount))).join("");
  const top = (s.topItems || []).slice(0, 5).map((i) => row(`${i.name} x ${i.qty}`, inr(i.amount))).join("");
  return page(width, `
    <h1>${esc(company || "Counter")}</h1>
    <div class="c b">DAY REPORT</div><div class="c m">${esc(s.date)}</div>
    <hr>
    <table>
      ${row("Bills", s.bills)}${s.cancelled ? row("Cancelled", s.cancelled) : ""}
      ${row("Items sold", s.units)}
      ${row("Gross", inr(s.gross))}${s.discount ? row("Discounts", `-${inr(s.discount)}`) : ""}
      ${row("Taxable", inr(s.subTotal))}
      ${row("CGST", inr(s.tax?.cgst))}${row("SGST", inr(s.tax?.sgst))}${num(s.tax?.igst) ? row("IGST", inr(s.tax.igst)) : ""}
      ${num(s.charges) ? row("Charges", inr(s.charges)) : ""}
      <tr class="big"><td>SALES</td><td>${inr(s.total)}</td></tr>
      ${row("Average bill", inr(s.average))}
    </table>
    <hr><div class="b">Collected ${inr(s.collected)}</div>
    <table>${methods}${num(s.pending) ? `<tr class="b"><td>Still to collect</td><td>${inr(s.pending)}</td></tr>` : ""}</table>
    ${top ? `<hr><div class="b">Top items</div><table>${top}</table>` : ""}
    ${hours ? `<hr><div class="b">By hour (bills)</div><table>${hours}</table>` : ""}
    <hr><div class="c m">Printed ${esc(time(Date.now()))}</div>`);
};

/** Print a page of HTML from a hidden frame. */
export const printHTML = (html) => new Promise((resolve) => {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none";
  document.body.appendChild(frame);
  const doc = frame.contentWindow.document;
  doc.open(); doc.write(html); doc.close();
  const go = () => {
    try { frame.contentWindow.focus(); frame.contentWindow.print(); } finally { setTimeout(() => { frame.remove(); resolve(); }, 1500); }
  };
  if (doc.readyState === "complete") setTimeout(go, 60); else frame.onload = () => setTimeout(go, 60);
});

// the paper size lives with the other POS device settings
import { getPos, setPos } from "./posSettings";
export const getPaper = () => getPos().printer.paper;
export const setPaper = (w) => { setPos({ printer: { paper: w === "58mm" ? "58mm" : "80mm" } }); };

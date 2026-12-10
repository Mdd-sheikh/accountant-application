import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { DOC_TYPES } from "./documentBuilder.js";
import { fontCss } from "./pdfFonts.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE_DIR = path.join(__dirname, "..", "template");

export const PDF_TEMPLATES = ["modern", "classic", "minimal", "service", "retail"];
export const DEFAULT_TEMPLATE = "modern";
export const DEFAULT_ACCENT = "#2a6ef5";

export const safeTemplate = (t) => (PDF_TEMPLATES.includes(t) ? t : DEFAULT_TEMPLATE);
export const safeAccent = (a) => (/^#[0-9a-f]{6}$/i.test(String(a || "")) ? String(a).toLowerCase() : DEFAULT_ACCENT);

// blend two #rrggbb colours (t = share of `b`)
const mix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

// Everything a user typed ends up inside HTML that a headless browser renders,
// so it must be escaped.
const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const money = (n) => Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric"
  }) : "-";

const DEFAULT_TERMS = {
  invoice: "Goods once sold will not be taken back unless found defective at the time of delivery. Payment is due by the date shown above.",
  quotation: "This quotation is valid until the date shown. Prices are subject to change after that date.",
  proforma: "This is not a tax invoice. A tax invoice will be issued on confirmation of the order.",
  challan: "Goods are delivered for the purpose stated and remain the property of the supplier until invoiced.",
  creditnote: "This credit note is issued against the invoice referenced above.",
  salesreturn: "Goods returned are subject to inspection by the supplier.",
};

const PAY_CSS = `
  .pay { display: flex; gap: 20px; align-items: center; margin-top: 18px; padding: 12px 16px; border: 1px dashed #c9d1e3; border-radius: 10px; page-break-inside: avoid; }
  .pay-qr { text-align: center; flex: none; }
  .pay-qr img { width: 92px; height: 92px; display: block; margin: 0 auto 3px; }
  .pay-qr small { display: block; font-size: 9px; line-height: 1.35; color: #666; }
  .pay-bank h4 { font-size: 9px; letter-spacing: 1.2px; text-transform: uppercase; color: #777; margin: 0 0 4px; font-weight: 700; }
  .pay-bank table { border-collapse: collapse; }
  .pay-bank td { font-size: 10.5px; padding: 1.5px 14px 1.5px 0; vertical-align: top; }
  .pay-bank td:first-child { color: #777; white-space: nowrap; }
  .pay-bank td:last-child { color: #111; font-weight: 600; }
  .pay-note { font-size: 10px; color: #777; margin-top: 4px; }
`;

const initials = (name) =>
  String(name || "B").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "B";

const line = (text, cls = "") => (text ? `<p${cls ? ` class="${cls}"` : ""}>${text}</p>` : "");

/**
 * Build the printable HTML for an invoice or any other sales document.
 * `type` is "invoice" or one of the document types.
 * `assets` = { logo, signature } as data URIs (see pdfAssets.js). Remote image
 * URLs are never written into the page.
 */
export const generateHTML = (doc, type = "invoice", assets = {}) => {
  const templateName = safeTemplate(assets.template);
  const accent = safeAccent(assets.accent);
  let template = fs.readFileSync(path.join(TEMPLATE_DIR, `invoice-${templateName}.html`), "utf-8");
  const meta = DOC_TYPES[type] || DOC_TYPES.invoice;
  const isInvoice = type === "invoice";

  const number = isInvoice ? doc.invoiceNumber : doc.docNumber;
  const dueDate = isInvoice ? doc.dueDate : doc.validUntil;
  const notes = isInvoice ? doc.Remark : doc.notes;
  const rows = doc.items || [];

  // ── TOTALS ────────────────────────────────────────────────────
  const noGst = doc.company?.gstEnabled === false;   // a business that does not charge GST: no tax columns, rows or "TAX" in the title
  if (noGst) template = template.split('<th class="r">Taxable</th><th class="r">GST</th>').join("").split("Taxable amount").join("Amount");
  const gstTotal = (doc.cgst || 0) + (doc.sgst || 0) + (doc.igst || 0);
  const totalQty = rows.reduce((acc, item) => acc + (item.quantity || 0), 0);

  // ── ITEMS TABLE ───────────────────────────────────────────────
  const itemsHTML = rows.map((item, index) => {
    const quantity = item.quantity || 0;
    const price = item.price || 0;
    const taxable = item.taxable ?? (price * quantity - (item.discount || 0));
    const gstRate = item.gstRate || 0;
    const taxAmount = item.taxAmount ?? (taxable * gstRate) / 100;
    const itemTotal = item.total ?? (taxable + taxAmount);
    const sub = [item.hsnCode && `HSN/SAC ${esc(item.hsnCode)}`, item.discount > 0 && `Discount ₹${money(item.discount)}`].filter(Boolean).join(" · ");

    return `
      <tr>
        <td>${index + 1}</td>
        <td><span class="item-name">${esc(item.name) || "-"}</span>${sub ? `<span class="item-sub">${sub}</span>` : ""}</td>
        <td class="r">${quantity}${item.unit ? ` ${esc(item.unit)}` : ""}</td>
        <td class="r">₹${money(price)}</td>
        ${noGst ? "" : `<td class="r">₹${money(taxable)}</td>
        <td class="r">₹${money(taxAmount)}<span class="item-sub">${gstRate}%</span></td>`}
        <td class="r"><b>₹${money(itemTotal)}</b></td>
      </tr>`;
  }).join("");

  // ── HEADER BLOCKS ─────────────────────────────────────────────
  const logoBlock = assets.logo
    ? `<img class="logo" src="${assets.logo}" alt="">`
    : `<div class="monogram">${esc(initials(doc.company?.name))}</div>`;

  const contact = [doc.company?.companyMobileNo && `Mobile: ${esc(doc.company.companyMobileNo)}`, doc.company?.companyEmail && esc(doc.company.companyEmail)].filter(Boolean).join(" &nbsp;·&nbsp; ");
  const companyLines = [
    line(esc(doc.company?.address)),
    doc.company?.gst ? line(`GSTIN: ${esc(doc.company.gst)}`, "gstin") : "",
    line(contact),
  ].join("");

  const custContact = [doc.customer?.phone && `Ph: ${esc(doc.customer.phone)}`, doc.customer?.customerEmail && esc(doc.customer.customerEmail)].filter(Boolean).join(" &nbsp;·&nbsp; ");
  const customerLines = [
    line(esc(doc.customer?.address)),
    doc.customer?.customerGst ? line(`<span class="strong">GSTIN:</span> ${esc(doc.customer.customerGst)}`) : "",
    line(custContact),
  ].join("");

  // ── META ──────────────────────────────────────────────────────
  const item = (label, value) => `<div><small>${esc(label)}</small><b>${value}</b></div>`;
  const metaParts = [item(meta.dateLabel, formatDate(doc.date || doc.createdAt))];
  if (meta.dueLabel) metaParts.push(item(meta.dueLabel, dueDate ? formatDate(dueDate) : "-"));
  metaParts.push(item("Place of supply", esc(doc.placeOfSupply) || "-"));
  if (doc.refInvoice?.invoiceNumber) metaParts.push(item("Against invoice", esc(doc.refInvoice.invoiceNumber)));
  if (doc.vehicleNo) metaParts.push(item("Vehicle", esc(doc.vehicleNo)));
  if (doc.transporter) metaParts.push(item("Transporter", esc(doc.transporter)));

  // ── TAX ROWS ──────────────────────────────────────────────────
  const row = (label, value) =>
    `<div class="t-row"><span>${label}</span><span>₹${money(value)}</span></div>`;
  let taxRows = doc.igst > 0
    ? row(`IGST`, doc.igst)
    : row("CGST", doc.cgst) + row("SGST", doc.sgst);
  if (!gstTotal) taxRows = noGst ? "" : row("GST", 0);
  if (doc.additionalCharges > 0) taxRows += row("Additional charges", doc.additionalCharges);

  // ── RECEIVED / BALANCE (invoices only) ────────────────────────
  let payableBlock = "";
  if (isInvoice) {
    const paid = doc.paidAmount || 0;
    const balance = Math.max(0, (doc.totalAmount || 0) - paid);
    if (paid > 0) {
      payableBlock = `<div class="t-row received" style="margin-top:6px"><span>Amount received</span><span>₹${money(paid)}</span></div>
        <div class="t-row due"><span>Balance due</span><span>₹${money(balance)}</span></div>`;
    }
  }

  // ── STATUS STAMP ──────────────────────────────────────────────
  let stamp = "";
  if (doc.status === "cancelled") stamp = `<div class="stamp cancelled">CANCELLED</div>`;
  else if (isInvoice && (doc.totalAmount || 0) > 0 && (doc.paidAmount || 0) >= doc.totalAmount) stamp = `<div class="stamp paid">PAID</div>`;

  // ── NOTES / TERMS ─────────────────────────────────────────────
  const noteBits = [];
  if (doc.reason) noteBits.push(`<h4>Reason</h4><p>${esc(doc.reason)}</p>`);
  if (notes) noteBits.push(`<h4>Notes</h4><p>${esc(notes)}</p>`);
  noteBits.push(`<h4>Terms &amp; conditions</h4><p>${esc(doc.terms || DEFAULT_TERMS[type])}</p>`);
  const notesBlock = `<div class="notes">${noteBits.join("")}</div>`;

  // ── HOW TO PAY (UPI QR + bank details) ────────────────────────
  let paymentBlock = "";
  const pay = assets.pay;
  if (pay) {
    const qr = pay.qr
      ? `<div class="pay-qr"><img src="${pay.qr}" alt=""><small>Scan with any UPI app<br><b>₹${money(pay.amount)}</b></small></div>`
      : "";
    const b = pay.bank;
    const bank = b
      ? `<div class="pay-bank"><h4>Pay by bank transfer</h4><table>
          ${b.name ? `<tr><td>Account name</td><td>${esc(b.name)}</td></tr>` : ""}
          ${b.bank ? `<tr><td>Bank</td><td>${esc(b.bank)}${b.branch ? `, ${esc(b.branch)}` : ""}</td></tr>` : ""}
          <tr><td>Account no.</td><td>${esc(b.account)}</td></tr>
          <tr><td>IFSC</td><td>${esc(b.ifsc)}</td></tr>
          ${pay.upiId ? `<tr><td>UPI ID</td><td>${esc(pay.upiId)}</td></tr>` : ""}
        </table></div>`
      : `<div class="pay-bank"><h4>Pay by UPI</h4><table><tr><td>UPI ID</td><td>${esc(pay.upiId)}</td></tr></table></div>`;
    paymentBlock = `<div class="pay">${qr}${bank}</div>`;
  }

  const signatureImg = assets.signature ? `<img src="${assets.signature}" alt="">` : "";

  // split/join keeps "$" in user text from being treated specially
  const put = (key, html) => { template = template.split(key).join(html); };

  const title = `${meta.title[0] && !(noGst && meta.title[0] === "TAX") ? meta.title[0] + " " : ""}${meta.title[1]}`;
  put("{{fontCss}}", fontCss());
  put("{{accent}}", accent);
  put("{{accentDark}}", mix(accent, "#000000", 0.38));
  put("{{accentSoft}}", mix(accent, "#ffffff", 0.9));
  put("{{docTitleNice}}", esc(title.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())));
  put("{{docTitle}}", esc(title));
  put("{{docNumber}}", esc(number));
  put("{{logoBlock}}", logoBlock);
  put("{{companyName}}", esc(doc.company?.name) || "-");
  put("{{companyLines}}", companyLines);
  put("{{stamp}}", stamp);
  put("{{customerName}}", esc(doc.customer?.name) || "-");
  put("{{customerLines}}", customerLines);
  put("{{metaBlock}}", metaParts.join(""));
  put("{{items}}", itemsHTML);
  put("{{amountInWords}}", esc(numberToWords(doc.totalAmount || 0)));
  put("{{totalItemsQty}}", `${rows.length} / ${totalQty}`);
  put("{{subTotal}}", money(doc.subTotal));
  put("{{taxRows}}", taxRows);
  put("{{billAmount}}", money(doc.totalAmount));
  put("{{payableBlock}}", payableBlock);
  put("{{notesBlock}}", notesBlock);
  put("{{paymentBlock}}", paymentBlock);
  put("{{payCss}}", PAY_CSS);
  put("{{signatureImg}}", signatureImg);

  return template;
};

// ════════════════════════════════════════════════════════════════
// AMOUNT IN WORDS  (handles up to crores)
// ════════════════════════════════════════════════════════════════
function numberToWords(amount) {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven",
    "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen",
    "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty",
    "Sixty", "Seventy", "Eighty", "Ninety"];

  const toWords = (n) => {
    if (n === 0) return "";
    if (n < 20) return ones[n] + " ";
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "") + " ";
    if (n < 1000) return ones[Math.floor(n / 100)] + " Hundred " + toWords(n % 100);
    if (n < 100000) return toWords(Math.floor(n / 1000)) + "Thousand " + toWords(n % 1000);
    if (n < 10000000) return toWords(Math.floor(n / 100000)) + "Lakh " + toWords(n % 100000);
    return toWords(Math.floor(n / 10000000)) + "Crore " + toWords(n % 10000000);
  };

  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);

  let result = "INR " + (toWords(rupees).trim() || "Zero") + " Rupees";
  if (paise > 0) result += " and " + toWords(paise).trim() + " Paise";
  result += " Only";

  return result;
}

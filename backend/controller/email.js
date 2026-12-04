// Send an invoice / document (or a payment reminder) to the customer by email,
// with the PDF attached and a share link.

import mongoose from "mongoose";
import invoice from "../models/invoice.js";
import documentModel from "../models/document.js";
import { mailConfigured, sendMail } from "../utils/mailer.js";
import { renderPDF, pdfFileName } from "../utils/generatePDF.js";
import { DOC_TYPES, newShareToken } from "../utils/documentBuilder.js";
import { balanceOf } from "../utils/invoiceStatus.js";

const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 20 emails per hour per account: enough for real use, too little for abuse
const sent = new Map();
const underLimit = (userId) => {
  const now = Date.now();
  const hits = (sent.get(String(userId)) || []).filter((t) => now - t < 3_600_000);
  if (hits.length >= 20) return false;
  hits.push(now);
  sent.set(String(userId), hits);
  return true;
};

const safeOrigin = (value) => {
  try {
    const u = new URL(value);
    return /^https?:$/.test(u.protocol) ? u.origin : "";
  } catch { return ""; }
};

/** Build + send the email. Throws on failure. */
export const sendInvoiceEmail = async ({ userId, doc, kind, to, message, template = "send", baseUrl }) => {
  const type = kind === "invoice" ? "invoice" : doc.type;
  const meta = DOC_TYPES[type];
  const number = kind === "invoice" ? doc.invoiceNumber : doc.docNumber;
  const company = doc.company?.name || "Bookwisely";

  if (!doc.shareToken) {
    doc.shareToken = newShareToken();
    await doc.save();
  }
  const origin = safeOrigin(process.env.FRONTEND_URL) || safeOrigin(baseUrl);
  const link = origin ? `${origin}/d/${doc.shareToken}` : "";

  const reminder = template === "reminder" && kind === "invoice";
  const balance = kind === "invoice" ? balanceOf(doc) : 0;
  const subject = reminder
    ? `Payment reminder: invoice ${number} from ${company}`
    : `${meta.label} ${number} from ${company}`;

  const greeting = `Hello ${doc.customer?.name || ""},`.replace(" ,", ",");
  const defaultBody = reminder
    ? `This is a friendly reminder that invoice ${number} has an outstanding balance of ${inr(balance)}${doc.dueDate ? `, due on ${new Date(doc.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}` : ""}. The invoice is attached for your reference.`
    : `Please find attached ${meta.label.toLowerCase()} ${number} for ${inr(doc.totalAmount)}.`;
  const body = (message && message.trim()) || defaultBody;

  const text = `${greeting}\n\n${body}\n${link ? `\nView online: ${link}\n` : ""}\nThank you,\n${company}`;
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:auto;color:#111936;line-height:1.6">
      <p>${esc(greeting)}</p>
      <p style="white-space:pre-line">${esc(body)}</p>
      <table style="margin:18px 0;border:1px solid #e6eaf3;border-radius:10px;padding:14px 18px;width:100%">
        <tr><td style="color:#8b94ad">${esc(meta.label)}</td><td style="text-align:right"><b>${esc(number)}</b></td></tr>
        <tr><td style="color:#8b94ad">Amount</td><td style="text-align:right"><b>${inr(doc.totalAmount)}</b></td></tr>
        ${reminder ? `<tr><td style="color:#8b94ad">Balance due</td><td style="text-align:right"><b style="color:#d98013">${inr(balance)}</b></td></tr>` : ""}
      </table>
      ${link ? `<p><a href="${esc(link)}" style="background:#2a6ef5;color:#fff;padding:11px 20px;border-radius:8px;text-decoration:none;display:inline-block">View ${esc(meta.label.toLowerCase())}</a></p>` : ""}
      <p style="color:#4b5675">Thank you,<br>${esc(company)}</p>
      <hr style="border:0;border-top:1px solid #e6eaf3;margin:22px 0">
      <p style="font-size:12px;color:#8b94ad">Sent with Bookwisely</p>
    </div>`;

  const pdf = await renderPDF(doc, type);

  return sendMail({
    to,
    subject,
    text,
    html,
    fromName: company,
    replyTo: doc.company?.companyEmail && EMAIL_RE.test(doc.company.companyEmail) ? doc.company.companyEmail : undefined,
    attachments: [{ filename: pdfFileName(doc, type), content: pdf, contentType: "application/pdf" }],
  });
};

// ================= API =================
export const emailStatus = (req, res) => {
  res.status(200).json({ success: true, configured: mailConfigured() });
};

export const sendEmail = async (req, res) => {
  try {
    if (!mailConfigured()) {
      return res.status(501).json({ success: false, message: "Email sending is not set up on the server yet. Ask your administrator to add the SMTP settings." });
    }

    const { kind, id, to, message, template, baseUrl } = req.body;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid id" });
    if (!EMAIL_RE.test(String(to || "").trim())) return res.status(400).json({ success: false, message: "Enter a valid email address" });
    if (message && String(message).length > 2000) return res.status(400).json({ success: false, message: "Message is too long" });

    const doc = kind === "invoice"
      ? await invoice.findOne({ _id: id, userId: req.user._id })
      : await documentModel.findOne({ _id: id, userId: req.user._id });
    if (!doc) return res.status(404).json({ success: false, message: "Not found" });
    if (doc.status === "cancelled") return res.status(400).json({ success: false, message: "Cancelled documents cannot be emailed" });

    if (!underLimit(req.user._id)) {
      return res.status(429).json({ success: false, message: "Email limit reached (20 per hour). Please try again later." });
    }

    await sendInvoiceEmail({ userId: req.user._id, doc, kind, to: String(to).trim(), message, template, baseUrl });
    res.status(200).json({ success: true, message: `Email sent to ${String(to).trim()}` });
  } catch (error) {
    console.error("EMAIL ERROR 👉", error.message);
    res.status(error.status || 500).json({ success: false, message: error.status === 501 ? error.message : "Could not send the email. Check the server's email settings." });
  }
};

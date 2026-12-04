import nodemailer from "nodemailer";

// Email is optional: it works once these variables are set on the server.
//   SMTP_HOST, SMTP_PORT (default 587), SMTP_USER, SMTP_PASS
//   MAIL_FROM (optional, e.g. "Bookwisely <billing@yourdomain.com>")
//   FRONTEND_URL (optional, the public site address used in share links)

export const mailConfigured = () =>
  !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

let transporter;
const getTransporter = () => {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
};

/** Logs in to the SMTP server without sending anything. */
export const checkMail = async () => {
  if (!mailConfigured()) return { ok: false, configured: false, reason: "SMTP_HOST, SMTP_USER and SMTP_PASS are not all set." };
  try { await getTransporter().verify(); return { ok: true, configured: true }; }
  catch (err) { return { ok: false, configured: true, reason: err.message }; }
};

export const sendMail = async ({ to, subject, text, html, attachments, replyTo, fromName }) => {
  if (!mailConfigured()) {
    const err = new Error("Email is not set up on the server yet");
    err.status = 501;
    throw err;
  }
  const address = process.env.MAIL_FROM || process.env.SMTP_USER;
  return getTransporter().sendMail({
    from: fromName && !process.env.MAIL_FROM ? `"${fromName.replace(/"/g, "")}" <${process.env.SMTP_USER}>` : address,
    to, subject, text, html, attachments, replyTo,
  });
};

// "How to pay" details printed on invoices and shown on the share page:
// a UPI deep link + QR code (any UPI app can scan it) and bank transfer details.

import QRCode from "qrcode";
import { round2, balanceOf } from "./invoiceStatus.js";

export const UPI_RE = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;
export const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const ACCOUNT_RE = /^\d{6,18}$/;

const enc = encodeURIComponent;

export const upiLink = ({ upiId, name, amount, note }) => {
  const params = [`pa=${enc(upiId)}`, `pn=${enc(String(name || "").slice(0, 60))}`];
  if (amount > 0) params.push(`am=${round2(amount).toFixed(2)}`);
  params.push("cu=INR");
  if (note) params.push(`tn=${enc(String(note).slice(0, 60))}`);
  return `upi://pay?${params.join("&")}`;
};

/**
 * Payment details for a document, or null when there is nothing to pay or the
 * company has not set up any way to be paid.
 *   type "invoice"  -> pay the outstanding balance
 *   type "proforma" -> pay the full amount (advance)
 */
export const buildPaymentInfo = async (doc, type, company) => {
  if (!company) return null;
  if (!["invoice", "proforma"].includes(type)) return null;
  if (doc.status === "cancelled") return null;

  const amount = type === "invoice" ? balanceOf(doc) : round2(doc.totalAmount);
  if (!(amount > 0)) return null;

  const hasUpi = UPI_RE.test(company.upiId || "");
  const hasBank = !!(company.bankAccountNumber && company.bankIfsc);
  if (!hasUpi && !hasBank) return null;

  const number = doc.invoiceNumber || doc.docNumber || "";
  let link = "";
  let qr = "";
  if (hasUpi) {
    link = upiLink({ upiId: company.upiId, name: company.bankAccountName || company.compnayName, amount, note: `${number}` });
    qr = await QRCode.toDataURL(link, { margin: 1, width: 260, errorCorrectionLevel: "M" });
  }

  return {
    amount,
    upiId: hasUpi ? company.upiId : "",
    link,
    qr,
    bank: hasBank
      ? {
          name: company.bankAccountName || company.compnayName || "",
          bank: company.bankName || "",
          account: company.bankAccountNumber,
          ifsc: company.bankIfsc,
          branch: company.bankBranch || "",
        }
      : null,
  };
};

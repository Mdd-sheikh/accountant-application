// Logos and signatures are turned into data URIs before the PDF is drawn, so the
// page never depends on the browser fetching a remote image and never lets
// user-supplied URLs make the server fetch arbitrary things.

import axios from "axios";
import companymodel from "../models/company.js";
import { PDF_TEMPLATES, safeAccent, safeTemplate } from "./generateHTML.js";
import { buildPaymentInfo } from "./payments.js";

// uploads go to Cloudinary; nothing else may be fetched
const ALLOWED_HOST = /(^|\.)cloudinary\.com$/i;
const MAX_BYTES = 3 * 1024 * 1024;

export const toDataUri = async (url) => {
  try {
    const u = new URL(String(url || "").trim());
    if (!/^https?:$/.test(u.protocol) || !ALLOWED_HOST.test(u.hostname)) return null;
    u.protocol = "https:";            // Cloudinary may hand back http:// links; always fetch securely

    const res = await axios.get(u.href, {
      responseType: "arraybuffer",
      timeout: 8000,
      maxContentLength: MAX_BYTES,
      maxRedirects: 0,
      validateStatus: (s) => s === 200,
    });
    const type = String(res.headers["content-type"] || "").split(";")[0].trim();
    if (!/^image\/(png|jpe?g|webp|gif)$/i.test(type)) return null;
    return `data:${type};base64,${Buffer.from(res.data).toString("base64")}`;
  } catch {
    return null;
  }
};

/**
 * Everything the template needs besides the document itself:
 * logo + signature (data URIs), the company's chosen design and accent colour,
 * and a `logoStatus` so callers can tell the user why a logo is missing.
 */
export const resolvePdfAssets = async (doc, overrides = {}) => {
  let live = null;
  if (doc.company?.companyId) {
    try {
      live = await companymodel.findOne({ _id: doc.company.companyId, userId: doc.userId })
        .select("compnayName companyProfile pdfTemplate pdfAccent upiId bankAccountName bankName bankAccountNumber bankIfsc bankBranch");
    } catch { /* ignore */ }
  }

  // the snapshot on the invoice first; invoices made before a logo existed use today's logo
  const candidates = [doc.company?.companyLogo, live?.companyProfile].filter(Boolean);
  const logoUrl = candidates[0];
  let logo = null;
  for (const url of candidates) {
    logo = await toDataUri(url);
    if (logo) break;
  }
  const signature = await toDataUri(doc.signature?.imageUrl);
  const type = doc.invoiceNumber ? "invoice" : doc.type;
  const pay = await buildPaymentInfo(doc, type, live).catch(() => null);

  return {
    logo,
    signature,
    template: safeTemplate(PDF_TEMPLATES.includes(overrides.template) ? overrides.template : live?.pdfTemplate),
    accent: safeAccent(/^#[0-9a-f]{6}$/i.test(String(overrides.accent || "")) ? overrides.accent : live?.pdfAccent),
    pay,
    logoStatus: logo ? "embedded" : logoUrl ? "failed" : "none",
  };
};

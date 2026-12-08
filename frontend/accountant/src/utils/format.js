// Shared number / date formatting for the logged-in app (Indian conventions).
import { toast } from "react-toastify";
import { startDownloadAnim } from "./downloadAnim";

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const inrWhole = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** ₹1,23,456.50 */
export const formatINR = (n) => inr.format(Number(n) || 0);

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

/** Money in the currency it was paid in: ₹1,500.00 or $20.00 */
export const formatMoney = (n, currency = "INR") => (currency === "USD" ? usd.format(Number(n) || 0) : formatINR(n));

/** The sign shown in front of a price. */
export const currencySymbol = (currency) => (currency === "USD" ? "$" : "₹");

/** ₹1,23,457 — for big KPI numbers */
export const formatINRWhole = (n) => inrWhole.format(Number(n) || 0);

/** ₹1.2L, ₹3.4Cr, ₹850 — for charts and tight spaces */
export const compactINR = (n) => {
  const v = Number(n) || 0;
  const a = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (a >= 1e7) return `${sign}₹${+(a / 1e7).toFixed(2)}Cr`;
  if (a >= 1e5) return `${sign}₹${+(a / 1e5).toFixed(2)}L`;
  if (a >= 1e3) return `${sign}₹${+(a / 1e3).toFixed(1)}K`;
  return `${sign}₹${Math.round(a)}`;
};

export const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "—";

export const todayISO = () => new Date().toISOString().split("T")[0];

export const addDaysISO = (days, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
};

export const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

export const STATUS_META = {
  // invoices
  paid: { label: "Paid", tone: "green" },
  partial: { label: "Partial", tone: "blue" },
  unpaid: { label: "Unpaid", tone: "amber" },
  overdue: { label: "Overdue", tone: "red" },
  cancelled: { label: "Cancelled", tone: "grey" },
  // other documents
  draft: { label: "Draft", tone: "grey" },
  sent: { label: "Sent", tone: "blue" },
  accepted: { label: "Accepted", tone: "green" },
  rejected: { label: "Rejected", tone: "red" },
  expired: { label: "Expired", tone: "amber" },
  converted: { label: "Converted", tone: "violet" },
  dispatched: { label: "Dispatched", tone: "blue" },
  delivered: { label: "Delivered", tone: "green" },
  issued: { label: "Issued", tone: "green" },
};

export const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

/** Turn an axios error into a message a person can act on. */
export const apiError = (err, fallback = "Something went wrong. Please try again.") => {
  if (!err?.response) return "Cannot reach the server. Check your internet connection.";
  const { status, data } = err.response;
  if (status === 404 && !data?.message) {
    return "This feature needs the latest backend. Redeploy your server and try again.";
  }
  if (status === 401) {
    // only a real login problem should say "session expired"; anything else shows what the server said
    const m = String(data?.message || "");
    const isLogin = data?.code === "AUTH" || /token|log in|user not found|account you belong/i.test(m);
    return isLogin || !m ? "Your session expired. Please log in again." : m;
  }
  return data?.message || fallback;
};

/** Download a CSV built in the browser. rows = array of arrays (first row = header). */
export const downloadCSV = (filename, rows) => {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const blob = new Blob(["﻿" + rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

/**
 * Fetch a PDF from the API. On failure the thrown Error carries the server's real
 * reason (the body of a failed blob request is a Blob, so it has to be read first).
 * Returns { blob, logo, template } where `logo` is "embedded" | "none" | "failed".
 */
export const fetchPDFBlob = async (axios, url) => {
  try {
    const res = await axios.get(url, { ...authHeaders(), responseType: "blob" });
    return { blob: res.data, logo: res.headers?.["x-pdf-logo"], template: res.headers?.["x-pdf-template"] };
  } catch (err) {
    let message = apiError(err, "The PDF could not be created. Please try again.");
    try {
      const text = await err.response?.data?.text?.();
      const json = JSON.parse(text);
      if (json?.message) message = json.message;
    } catch { /* body was not JSON */ }
    const e = new Error(message);
    e.status = err.response?.status;
    throw e;
  }
};

/** A sentence for the user when the logo did not make it onto the PDF. */
export const logoHint = (status) =>
  status === "none"
    ? "This PDF has no company logo. Upload one under Company → Logo, then download again."
    : status === "failed"
      ? "Your company logo could not be loaded for the PDF. Please upload it again under Company."
      : "";

export const saveBlob = (blob, filename) => {
  const href = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => window.URL.revokeObjectURL(href), 1500);
};

/** Download an authenticated PDF from the API (throws an Error with a readable message). */
export const downloadPDF = async (axios, url, filename) => {
  const anim = startDownloadAnim(filename);          // the "preparing your invoice" animation
  try {
    const { blob, logo } = await fetchPDFBlob(axios, url);
    saveBlob(blob, filename);
    anim.done(filename);
    const hint = logoHint(logo);
    if (hint) toast.info(hint, { autoClose: 8000 });
  } catch (err) {
    anim.fail();                                      // the caller shows the error
    throw err;
  }
};

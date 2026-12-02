import React from "react";
import useFeature, { FEATURE_LABELS } from "../../utils/useFeature";
import "./FeatureGate.css";

/** A small padlock for buttons and menu items whose tool is not in the plan. Renders nothing when unlocked. */
export const Lock = ({ feature, className = "" }) => {
  const { locked, planName } = useFeature(feature);
  return locked ? <i className={`fa-solid fa-lock fg-lock ${className}`} title={`${planName} feature`} aria-label={`${planName} feature`} /> : null;
};

const WHAT = {
  ask: "Ask questions about your sales, dues and expenses in plain words, by typing or by voice.",
  digest: "A morning summary of what you collected, what is overdue and what is due today, on WhatsApp or email.",
  accountant: "Send your CA one read-only link instead of exporting files every month.",
  bank: "Upload a bank statement and match payments to invoices automatically.",
  gst: "GSTR-1 and GSTR-3B figures, due dates and a pre-filing check, ready to download.",
  scan: "Take a photo of a bill and the expense form fills itself in.",
  reminders: "Customers get polite payment reminders before and after the due date, without you lifting a finger.",
  insights: "Cash-flow forecast, who pays late, and a health check that spots mistakes before your customers do.",
  team: "Give your accountant and staff their own logins, with roles that limit what they can change.",
  activity: "See who created, changed or cancelled what, and when. Kept for a year.",
  design: "Choose how your invoices and quotations look as PDFs, and use your brand colour.",
};

/** Shows its children when the plan allows the tool, otherwise a friendly locked card with an upgrade button. */
const FeatureGate = ({ feature, icon = "fa-crown", children }) => {
  const { locked, unlock, planName } = useFeature(feature);
  if (!locked) return children;
  return (
    <section className="ac-card fg-card">
      <span className="fg-ico"><i className={`fa-solid ${icon}`} /><b><i className="fa-solid fa-lock" /></b></span>
      <h2>{FEATURE_LABELS[feature]} <em>{planName}</em></h2>
      <p>{WHAT[feature]}</p>
      <button type="button" className="ac-btn ac-btn-primary" onClick={unlock}><i className="fa-solid fa-crown" /> Unlock with {planName}</button>
      <small>{planName === "Standard" ? "Included in Standard and Premium. " : ""}Your data is safe. Everything here switches on as soon as you upgrade.</small>
    </section>
  );
};

export default FeatureGate;

import React, { useContext } from "react";
import { Link } from "react-router-dom";
import { Context } from "../context/Context";
import { FALLBACK_PLANS } from "../utils/planBus";
import "../pages/topics/topic.css";

/**
 * A plain summary of what Bookwisely is, in the shape search engines and AI summaries read best:
 * one definition sentence, a list of key features with bold labels, who it is for, and the price.
 * Prices come from the live plans, in rupees.
 */
const FEATURES = [
  ["Invoices from a message, photo or voice", "Paste a WhatsApp order, snap a bill or speak, and get a draft GST invoice to check and save."],
  ["GST done for you", "CGST, SGST and IGST are worked out from the place of supply, with HSN or SAC codes and the amount in words."],
  ["Share and get paid", "Send a link on WhatsApp or email with a PDF and a UPI QR code, and record part payments."],
  ["Chase late payers", "One-tap follow-ups for overdue invoices, plus automatic reminders on Premium."],
  ["Team and accountant access", "Roles for staff, an activity log of who changed what, and a read-only link for your CA."],
  ["GST filing helper", "GSTR-1 and GSTR-3B figures worked out from your invoices. Bookwisely does not file returns for you."],
];

const EXPLORE = [
  ["/free-gst-billing-software", "Free GST billing software"],
  ["/gst-invoice-generator", "GST invoice generator"],
  ["/gst-bill-maker-online", "GST bill maker online"],
  ["/gst-invoice-format", "GST invoice format"],
  ["/whatsapp-gst-invoice", "WhatsApp GST invoice"],
  ["/voice-invoice-app", "Voice invoice app"],
  ["/gst-billing-software-for-small-business", "Billing software for small business"],
  ["/invoice-app-for-android-iphone", "Invoice app for Android and iPhone"],
];

const AtAGlance = () => {
  const { rawPlans } = useContext(Context);
  const plans = rawPlans?.length ? rawPlans : FALLBACK_PLANS;
  const rupees = (key) => `₹${(plans.find((p) => p.key === key) || FALLBACK_PLANS.find((p) => p.key === key)).price.monthly}`;

  return (
    <section className="lp-section lp-section-alt" aria-labelledby="glance-title">
      <div className="lp-container tp-prose">
        <h2 id="glance-title">Bookwisely at a glance</h2>
        <p><strong>Bookwisely is GST billing and invoicing software designed for small businesses, shops, traders and freelancers in India.</strong> It is a web app at bookwisely.in that works on a phone or a computer with nothing to install.</p>

        <h3>Key features</h3>
        <ul>
          {FEATURES.map(([label, text]) => <li key={label}><strong>{label}:</strong> {text}</li>)}
        </ul>

        <h3>Who it is for</h3>
        <p>Shops, traders, wholesalers, freelancers, consultants and small service businesses that issue GST invoices to customers in India.</p>

        <h3>Price</h3>
        <p>A free plan with 10 invoices. Standard is {rupees("standard")} a month and Premium is {rupees("premium")} a month, with yearly plans that save two months. Customers outside India pay in US dollars.</p>

        <h3>Popular pages</h3>
        <ul className="tp-links">
          {EXPLORE.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}
        </ul>
      </div>
    </section>
  );
};

export default AtAGlance;

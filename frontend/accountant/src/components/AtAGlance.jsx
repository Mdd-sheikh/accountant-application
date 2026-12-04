import React, { useContext } from "react";
import { Link } from "react-router-dom";
import { Context } from "../context/Context";
import { FALLBACK_PLANS } from "../utils/planBus";
import Reveal from "../landing-page/shared/Reveal";
import ClockBlock from "./ClockBlock";
import "./AtAGlance.css";

/**
 * "Bookwisely at a glance": a plain summary of what Bookwisely is, in the shape search engines and AI summaries read best
 * (one definition sentence, key features with bold labels, who it is for, the price), shown as a pull-quote and a grid of
 * cards. Each card follows the mouse with a soft glow and its icon tile fills with the brand colour on hover.
 * Prices come from the live plans, in rupees.
 */
const FEATURES = [
  ["fa-wand-magic-sparkles", "Invoices from a message, photo or voice", "Paste a WhatsApp order, snap a bill or speak, and get a draft GST invoice to check and save."],
  ["fa-percent", "GST done for you", "CGST, SGST and IGST are worked out from the place of supply, with HSN or SAC codes and the amount in words."],
  ["fa-qrcode", "Share and get paid", "Send a link on WhatsApp or email with a PDF and a UPI QR code, and record part payments."],
  ["fa-bell", "Chase late payers", "One-tap follow-ups for overdue invoices, plus automatic reminders on Premium."],
  ["fa-users", "Team and accountant access", "Roles for staff, an activity log of who changed what, and a read-only link for your CA."],
  ["fa-file-invoice", "GST filing helper", "GSTR-1 and GSTR-3B figures worked out from your invoices. Bookwisely does not file returns for you."],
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

// the glow inside a card follows the mouse (set as CSS variables, so React does not re-render)
const follow = (e) => {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - r.left}px`);
  el.style.setProperty("--my", `${e.clientY - r.top}px`);
};

/** `definition={false}` leaves out the one-sentence definition (the home page does not show it; other pages do). */
const AtAGlance = ({ definition = true }) => {
  const { rawPlans } = useContext(Context);
  const plans = rawPlans?.length ? rawPlans : FALLBACK_PLANS;
  const rupees = (key) => `₹${(plans.find((p) => p.key === key) || FALLBACK_PLANS.find((p) => p.key === key)).price.monthly}`;

  return (
    <section className="lp-section lp-section-alt aag" aria-labelledby="glance-title">
      <div className="lp-container">
        <Reveal className="aag-head">
          <span className="lp-eyebrow">In short</span>
          <h2 id="glance-title">Bookwisely at a glance</h2>
        </Reveal>

        {definition && <Reveal>
          <blockquote className="aag-quote">
            <p><strong>Bookwisely is GST billing and invoicing software designed for small businesses, shops, traders and freelancers in India.</strong> It is a web app at bookwisely.in that works on a phone or a computer with nothing to install.</p>
          </blockquote>
        </Reveal>}

        <ClockBlock />

        <h3 className="aag-sub">Key features</h3>
        <ul className="aag-grid">
          {FEATURES.map(([icon, label, text], i) => (
            <li key={label}>
              <Reveal className="aag-card" delay={i * 0.06} y={20} onMouseMove={follow}>
                <span className="aag-ico" aria-hidden="true"><i className={`fa-solid ${icon}`} /></span>
                <p><strong>{label}</strong><span className="aag-sr">: </span>{text}</p>
              </Reveal>
            </li>
          ))}
        </ul>

        <div className="aag-two">
          <Reveal className="aag-card aag-panel" onMouseMove={follow}>
            <span className="aag-ico" aria-hidden="true"><i className="fa-solid fa-store" /></span>
            <h3>Who it is for</h3>
            <p>Shops, traders, wholesalers, freelancers, consultants and small service businesses that issue GST invoices to customers in India.</p>
          </Reveal>
          <Reveal className="aag-card aag-panel" delay={0.08} onMouseMove={follow}>
            <span className="aag-ico" aria-hidden="true"><i className="fa-solid fa-indian-rupee-sign" /></span>
            <h3>Price</h3>
            <p>A free plan with 10 invoices. Standard is {rupees("standard")} a month and Premium is {rupees("premium")} a month, with yearly plans that save two months. Customers outside India pay in US dollars.</p>
          </Reveal>
        </div>

        <h3 className="aag-sub">Popular pages</h3>
        <ul className="aag-links">
          {EXPLORE.map(([to, label]) => (
            <li key={to}><Link to={to}>{label}<i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link></li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default AtAGlance;

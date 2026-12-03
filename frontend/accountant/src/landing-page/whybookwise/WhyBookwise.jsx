import React from "react";
import Reveal from "../shared/Reveal";

const pillars = [
  {
    icon: "fa-indian-rupee-sign",
    title: "Built for India",
    text: "CGST, SGST and IGST, HSN codes, GSTIN lookup and place-of-supply handled for you, so every invoice is ready to file.",
  },
  {
    icon: "fa-bolt",
    title: "Invoices in seconds",
    text: "Paste a WhatsApp order, snap a bill or just speak. Bookwisely fills in the customer, items and tax, and you only review.",
  },
  {
    icon: "fa-hand-holding-dollar",
    title: "Get paid faster",
    text: "Share by WhatsApp, email or PDF, send payment reminders, and see who is late before it affects your cash flow.",
  },
  {
    icon: "fa-people-group",
    title: "Made for your team",
    text: "Give your accountant or staff their own login with roles and permissions, with an activity log for accountability.",
  },
];

const WhyBookwise = () => (
  <section id="why" className="lp-section">
    <div className="lp-container">
      <Reveal className="lp-section-head">
        <span className="lp-eyebrow">Why Bookwisely</span>
        <h2>Billing software that works the way Indian businesses do</h2>
        <p>
          Most billing tools are built around forms and spreadsheets. Bookwisely is built around how you
          actually work: orders on WhatsApp, bills on paper, and GST that has to be right.
        </p>
      </Reveal>

      <div className="lp-why-grid">
        {pillars.map((p, i) => (
          <Reveal key={p.title} delay={i * 0.08} y={22} className="lp-why-card">
            <div className="lp-why-icon"><i className={`fa-solid ${p.icon}`} /></div>
            <h3>{p.title}</h3>
            <p>{p.text}</p>
          </Reveal>
        ))}
      </div>
    </div>
  </section>
);

export default WhyBookwise;

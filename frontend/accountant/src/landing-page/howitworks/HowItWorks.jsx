import React from "react";
import Reveal from "../shared/Reveal";

const stats = [
  { text: "CGST · SGST · IGST", label: "Tax components handled" },
  { text: "A4 PDF", label: "Print-ready invoices" },
  { text: "GSTIN", label: "Lookup built in" },
  { text: "₹0", label: "To get started" },
];

const steps = [
  {
    icon: "fa-user-plus",
    title: "Create your account",
    text: "Sign up in under a minute and add your company details, GSTIN and logo.",
  },
  {
    icon: "fa-pen-to-square",
    title: "Add customers & items",
    text: "Save customers and products once. GST details can be fetched from the GSTIN.",
  },
  {
    icon: "fa-file-pdf",
    title: "Generate & share",
    text: "Create a GST-ready invoice and download a professional PDF in one click.",
  },
];

const HowItWorks = () => (
  <>
    <section className="lp-stats">
      <div className="lp-container lp-stats-grid">
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.08} y={20} className="lp-stat">
            <strong>{s.text}</strong>
            <span>{s.label}</span>
          </Reveal>
        ))}
      </div>
    </section>

    <section id="how-it-works" className="lp-section lp-section-alt">
      <div className="lp-container">
        <Reveal className="lp-section-head">
          <span className="lp-eyebrow">How it works</span>
          <h2>From sign-up to paid invoice in three steps</h2>
          <p>No training, no spreadsheets — just a clean workflow that gets out of your way.</p>
        </Reveal>

        <div className="lp-steps">
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.15} className="lp-step">
              <div className="lp-step-num">{i + 1}</div>
              <div className="lp-step-icon"><i className={`fa-solid ${s.icon}`} /></div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  </>
);

export default HowItWorks;

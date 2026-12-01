import React from "react";
import Reveal from "../shared/Reveal";

// "Typical" means the common baseline of basic billing apps, not any named product.
const rows = [
  { feature: "GST invoices with CGST / SGST / IGST", us: true, typical: true },
  { feature: "PDF, WhatsApp and email sharing", us: true, typical: true },
  { feature: "Create an invoice from a pasted message", us: true, typical: false },
  { feature: "Create an invoice from a photo of a bill", us: true, typical: false },
  { feature: "Create an invoice by speaking (English / Hindi)", us: true, typical: false, note: "Premium" },
  { feature: "Late-payer score for each customer", us: true, typical: false },
  { feature: "Cash-flow forecast", us: true, typical: false },
  { feature: "Search in plain English (“unpaid this month”)", us: true, typical: false },
  { feature: "Catches GST mistakes and duplicates before you send", us: true, typical: false },
  { feature: "Team members with roles and an activity log", us: true, typical: true },
];

const Mark = ({ ok }) =>
  ok
    ? <span className="lp-cmp-yes" aria-label="Included"><i className="fa-solid fa-check" /></span>
    : <span className="lp-cmp-no" aria-label="Usually not included"><i className="fa-solid fa-minus" /></span>;

const Comparison = () => (
  <section id="compare" className="lp-section">
    <div className="lp-container">
      <Reveal className="lp-section-head">
        <span className="lp-eyebrow">Compare</span>
        <h2>More than a billing form</h2>
        <p>Most invoicing apps stop at creating an invoice. Bookwise helps you create it faster, get it right, and get paid.</p>
      </Reveal>

      <Reveal className="lp-cmp" y={20}>
        <div className="lp-cmp-head">
          <span>Feature</span>
          <span className="lp-cmp-us">Bookwise</span>
          <span>Typical billing apps</span>
        </div>
        {rows.map((r) => (
          <div className="lp-cmp-row" key={r.feature}>
            <span>
              {r.feature}
              {r.note && <em className="lp-cmp-note">{r.note}</em>}
            </span>
            <span className="lp-cmp-us"><Mark ok={r.us} /></span>
            <span><Mark ok={r.typical} /></span>
          </div>
        ))}
      </Reveal>
      <p className="lp-cmp-foot">“Typical billing apps” describes the common baseline of basic invoicing tools. Features vary by product and plan.</p>
    </div>
  </section>
);

export default Comparison;

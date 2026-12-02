import React, { useContext } from "react";
import Reveal from "../shared/Reveal";
import { Context } from "../../context/Context";
import "./InvoiceTemplates.css";

const ITEMS = [
  { name: "Blue Widget", sub: "HSN 8517 · 2 pcs", amt: "₹1,000" },
  { name: "Consulting", sub: "SAC 998311 · 1 job", amt: "₹5,000" },
];

const TEMPLATES = [
  {
    key: "modern",
    name: "Modern",
    text: "A bold colour band and a clean, rounded layout. Great for everyday GST invoices.",
    plan: "All plans",
  },
  {
    key: "classic",
    name: "Classic",
    text: "The traditional boxed GST invoice with ruled lines that accountants and banks know well.",
    plan: "Standard & Premium",
  },
  {
    key: "minimal",
    name: "Minimal",
    text: "Light and airy, with thin lines and lots of space. Quietly professional.",
    plan: "Standard & Premium",
  },
];

const DOCS = ["Tax invoice", "Quotation", "Proforma invoice", "Delivery challan", "Credit note", "Sales return"];

const POINTS = [
  { icon: "fa-image", text: "Your logo and company details on every page" },
  { icon: "fa-palette", text: "Your own brand colour" },
  { icon: "fa-percent", text: "CGST, SGST and IGST split with HSN / SAC codes" },
  { icon: "fa-qrcode", text: "UPI QR code and bank details so customers can pay" },
  { icon: "fa-signature", text: "Your signature above “Authorized Signatory”" },
  { icon: "fa-file-pdf", text: "Print-ready A4 PDF, shared on WhatsApp or email" },
];

/** A small, realistic preview of one invoice design (drawn in HTML so it stays sharp at any size). */
const Paper = ({ variant }) => (
  <div className={`it-paper it-${variant}`} aria-hidden="true">
    {variant === "modern" && (
      <div className="it-band">
        <span className="it-logo">B</span>
        <div><b>Sharma Traders</b><small>GSTIN 27ABCDE1234F1Z5</small></div>
        <em>TAX INVOICE</em>
      </div>
    )}
    {variant === "classic" && (
      <div className="it-head">
        <b>Sharma Traders</b>
        <small>12 Market Road, Mumbai · GSTIN 27ABCDE1234F1Z5</small>
        <em>TAX INVOICE</em>
      </div>
    )}
    {variant === "minimal" && (
      <div className="it-head">
        <div><b>Sharma Traders</b><small>GSTIN 27ABCDE1234F1Z5</small></div>
        <em>Invoice</em>
      </div>
    )}

    <div className="it-meta">
      <div><small>Bill to</small><b>Mehta Stores</b><span>Pune, Maharashtra</span></div>
      <div className="r"><small>Invoice no.</small><b>INV/2026/0042</b><span>Due 15 Dec 2026</span></div>
    </div>

    <div className="it-table">
      <div className="it-tr it-th"><span>Item</span><span className="r">Amount</span></div>
      {ITEMS.map((i) => (
        <div className="it-tr" key={i.name}><span><b>{i.name}</b><small>{i.sub}</small></span><span className="r">{i.amt}</span></div>
      ))}
    </div>

    <div className="it-totals">
      <div><span>CGST 9%</span><span>₹540</span></div>
      <div><span>SGST 9%</span><span>₹540</span></div>
      <div className="it-grand"><span>Total</span><span>₹7,080</span></div>
    </div>

    <div className="it-foot">
      <span className="it-qr" />
      <small>Pay by UPI · sharma@bank</small>
      <span className="it-sign">Authorized Signatory</span>
    </div>
  </div>
);

const InvoiceTemplates = () => {
  const { setShowLoginPopUp } = useContext(Context);

  return (
    <section id="templates" className="lp-section">
      <div className="lp-container">
        <Reveal className="lp-section-head">
          <span className="lp-eyebrow">Invoice templates</span>
          <h2>Invoices that look as professional as your business</h2>
          <p>Choose a design, add your logo and brand colour, and every invoice, quotation and credit note you send uses it.</p>
        </Reveal>

        <div className="it-grid">
          {TEMPLATES.map((t, i) => (
            <Reveal key={t.key} delay={i * 0.1} y={24} className="it-card">
              <Paper variant={t.key} />
              <div className="it-cap">
                <h3>{t.name}</h3>
                <span className="it-plan">{t.plan}</span>
                <p>{t.text}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal y={20} className="it-more">
          <div className="it-docs">
            <h4>One design for every document</h4>
            <ul>{DOCS.map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
          <ul className="it-points">
            {POINTS.map((p) => <li key={p.text}><i className={`fa-solid ${p.icon}`} />{p.text}</li>)}
          </ul>
        </Reveal>

        <div className="it-cta">
          <button type="button" className="lp-btn lp-btn-primary lp-btn-lg" onClick={() => setShowLoginPopUp(true)}>
            Create your first invoice free
          </button>
          <p>Every account starts with the Modern design. Classic and Minimal come with Standard and Premium.</p>
        </div>
      </div>
    </section>
  );
};

export default InvoiceTemplates;

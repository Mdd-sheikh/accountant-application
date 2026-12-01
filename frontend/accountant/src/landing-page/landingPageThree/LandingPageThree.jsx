import React from "react";

const items = [
  "Create GST Invoices", "Invoice from a Message", "Invoice from a Photo", "Voice Invoices",
  "Late-Payer Scores", "Cash-Flow Forecast", "Auto Calculated Taxes", "PDF in One Click",
  "Customer Management", "Real-Time Analytics", "Mobile Ready",
];

/** Infinite marquee. The list is rendered twice so the loop is seamless. */
const LandingPageThree = () => (
  <div className="lp-ticker" aria-hidden="true">
    <div className="lp-ticker-track">
      {[...items, ...items].map((item, i) => (
        <span key={i} className="lp-ticker-item">
          <i className="fa-solid fa-circle lp-ticker-dot" />
          {item}
        </span>
      ))}
    </div>
  </div>
);

export default LandingPageThree;

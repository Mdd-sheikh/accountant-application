import React, { useContext, useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../shared/Reveal";
import { Context } from "../../context/Context";
import CurrencySwitch from "../../components/CurrencySwitch";
import { currencySymbol } from "../../utils/format";
import { FALLBACK_PLANS, planFeatures, bestYearlySaving, yearlySavingFor } from "../../utils/planBus";

const blurb = {
  free: "Try Bookwisely with your first invoices.",
  standard: "For growing businesses: GST filing, insights, team and your own invoice design.",
  premium: "Everything, plus Ask your books, bank import, accountant access and voice.",
};

const Pricing = () => {
  const { setShowLoginPopUp, plans: livePlans, currency } = useContext(Context);
  const sym = currencySymbol(currency);
  const PLANS = livePlans?.length ? livePlans : FALLBACK_PLANS;
  const [cycle, setCycle] = useState("monthly");

  return (
    <section id="pricing" className="lp-section lp-section-alt">
      <div className="lp-container">
        <Reveal className="lp-section-head">
          <span className="lp-eyebrow">Pricing</span>
          <h2>Simple pricing that grows with you</h2>
          <p>Start free. Upgrade when you need more invoices, GST filing and insights, or the smart tools that save you hours.</p>
        </Reveal>

        <div className="lp-bill-toggle" role="group" aria-label="Billing period">
          <button type="button" className={cycle === "monthly" ? "on" : ""} onClick={() => setCycle("monthly")}>Monthly</button>
          <button type="button" className={cycle === "yearly" ? "on" : ""} onClick={() => setCycle("yearly")}>Yearly {bestYearlySaving(PLANS).pct > 0 && <em>Save up to {bestYearlySaving(PLANS).pct}%</em>}</button>
        </div>

        <CurrencySwitch />

        <div className="lp-price-grid">
          {PLANS.map((p, i) => (
            <Reveal key={p.key} delay={i * 0.1} y={24} className={`lp-price-card ${p.key === "premium" ? "pop" : ""}`}>
              {p.key === "premium" && <span className="lp-price-flag">Most complete</span>}
              <h3>{p.name}</h3>
              <p className="lp-price-blurb">{blurb[p.key]}</p>
              <div className="lp-price-amt">
                <strong>{p.price[cycle] === 0 ? "Free" : `${sym}${p.price[cycle]}`}</strong>
                {p.price[cycle] > 0 && <span>/{cycle === "monthly" ? "month" : "year"}</span>}
              </div>
              {cycle === "yearly" && p.price.yearly > 0 && <p className="lp-price-save">{yearlySavingFor(p) > 0 ? `Save ${sym}${yearlySavingFor(p)} a year` : `That is ${sym}${Math.round(p.price.yearly / 12)} a month`}</p>}
              <ul>
                {planFeatures(p).map((f) => <li key={f}><i className="fa-solid fa-check" />{f}</li>)}
              </ul>
              <button
                type="button"
                className={`lp-btn ${p.key === "premium" ? "lp-btn-primary" : "lp-btn-outline"}`}
                onClick={() => setShowLoginPopUp(true)}
              >
                {p.key === "free" ? "Start for free" : `Choose ${p.name}`}
              </button>
            </Reveal>
          ))}
        </div>
        <p className="lp-price-foot">All plans include GST invoices, PDF and WhatsApp sharing, customer management and a guided setup with demo data. <Link to="/billing">See full plan details</Link></p>
      </div>
    </section>
  );
};

export default Pricing;

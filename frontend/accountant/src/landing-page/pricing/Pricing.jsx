import React, { useContext, useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../shared/Reveal";
import { Context } from "../../context/Context";
import { FALLBACK_PLANS, planFeatures } from "../../utils/planBus";

const blurb = {
  free: "Try Bookwise with your first invoices.",
  standard: "For growing businesses that invoice every week.",
  premium: "Unlimited invoices, a bigger team, and voice.",
};

const Pricing = () => {
  const { setShowLoginPopUp } = useContext(Context);
  const [cycle, setCycle] = useState("monthly");

  return (
    <section id="pricing" className="lp-section lp-section-alt">
      <div className="lp-container">
        <Reveal className="lp-section-head">
          <span className="lp-eyebrow">Pricing</span>
          <h2>Simple pricing that grows with you</h2>
          <p>Start free. Upgrade only when you need more invoices, a team or Smart Fill.</p>
        </Reveal>

        <div className="lp-bill-toggle" role="group" aria-label="Billing period">
          <button type="button" className={cycle === "monthly" ? "on" : ""} onClick={() => setCycle("monthly")}>Monthly</button>
          <button type="button" className={cycle === "yearly" ? "on" : ""} onClick={() => setCycle("yearly")}>Yearly <em>2 months free</em></button>
        </div>

        <div className="lp-price-grid">
          {FALLBACK_PLANS.map((p, i) => (
            <Reveal key={p.key} delay={i * 0.1} y={24} className={`lp-price-card ${p.key === "premium" ? "pop" : ""}`}>
              {p.key === "premium" && <span className="lp-price-flag">Most complete</span>}
              <h3>{p.name}</h3>
              <p className="lp-price-blurb">{blurb[p.key]}</p>
              <div className="lp-price-amt">
                <strong>{p.price[cycle] === 0 ? "Free" : `₹${p.price[cycle]}`}</strong>
                {p.price[cycle] > 0 && <span>/{cycle === "monthly" ? "month" : "year"}</span>}
              </div>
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
        <p className="lp-price-foot">All plans include GST invoices, PDF sharing and customer management. <Link to="/billing">See full plan details</Link></p>
      </div>
    </section>
  );
};

export default Pricing;

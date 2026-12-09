import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../shared/Reveal";
import { Context } from "../../context/Context";
import CurrencySwitch from "../../components/CurrencySwitch";
import { currencySymbol } from "../../utils/format";
import { FALLBACK_PLANS, planFeatures, bestYearlySaving, yearlySavingFor } from "../../utils/planBus";
import PriceCount from "./PriceCount";
import "./Pricing.css";

const blurb = {
  free: "Try Bookwisely with your first invoices.",
  standard: "For growing businesses: GST filing, insights, team and your own invoice design.",
  premium: "Everything, plus Ask your books, bank import, accountant access and voice.",
};

const Pricing = () => {
  const { setShowLoginPopUp, plans: livePlans, currency } = useContext(Context);
  const sym = currencySymbol(currency);
  const PLANS = livePlans?.length ? livePlans : FALLBACK_PLANS;
  const best = bestYearlySaving(PLANS);
  const [cycle, setCycle] = useState("monthly");

  // `tick` goes up on every switch. The highlight class alternates between "a" and "b", which restarts the
  // highlighter sweep each time without rebuilding the card (so the count keeps running smoothly).
  const [tick, setTick] = useState(0);
  const hl = tick ? `pr-hl ${tick % 2 ? "a" : "b"}` : "";
  const choose = (c) => { if (c !== cycle) { setCycle(c); setTick((t) => t + 1); } };

  // the sliding pill behind the two toggle buttons
  const monthlyBtn = useRef(null);
  const yearlyBtn = useRef(null);
  const [thumb, setThumb] = useState({ left: 5, width: 0 });
  useLayoutEffect(() => {
    const place = () => {
      const b = (cycle === "monthly" ? monthlyBtn : yearlyBtn).current;
      if (b) setThumb({ left: b.offsetLeft, width: b.offsetWidth });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [cycle, best.pct]);
  useEffect(() => { document.fonts?.ready?.then(() => { const b = (cycle === "monthly" ? monthlyBtn : yearlyBtn).current; if (b) setThumb({ left: b.offsetLeft, width: b.offsetWidth }); }); }, [cycle]);

  return (
    <section id="pricing" className="lp-section lp-section-alt">
      <div className="lp-container">
        <Reveal className="lp-section-head">
          <span className="lp-eyebrow">Pricing</span>
          <h2>Simple pricing that grows with you</h2>
          <p>Start free. Upgrade when you need more invoices, GST filing and insights, or the smart tools that save you hours.</p>
        </Reveal>

        <div className="lp-bill-toggle pr-tg" role="group" aria-label="Billing period">
          <span className="pr-thumb" style={{ width: thumb.width, transform: `translateX(${thumb.left}px)` }} aria-hidden="true" />
          <button ref={monthlyBtn} type="button" className={cycle === "monthly" ? "on" : ""} aria-pressed={cycle === "monthly"} onClick={() => choose("monthly")}>Monthly</button>
          <button ref={yearlyBtn} type="button" className={cycle === "yearly" ? "on" : ""} aria-pressed={cycle === "yearly"} onClick={() => choose("yearly")}>
            Yearly {best.pct > 0 && <em className={cycle === "yearly" ? "" : "nudge"}>Save up to <PriceCount value={best.pct} suffix="%" duration={0.9} /></em>}
          </button>
        </div>

        <CurrencySwitch />

        <div className="lp-price-grid">
          {PLANS.map((p, i) => {
            const amount = p.price[cycle];
            const saving = yearlySavingFor(p);
            return (
              <Reveal key={p.key} delay={i * 0.1} y={24} className={`lp-price-card ${p.key === "premium" ? "pop" : ""}`}>
                {p.key === "premium" && <span className="lp-price-flag">Most complete</span>}
                <h3>{p.name}</h3>
                <p className="lp-price-blurb">{blurb[p.key]}</p>
                <div className="lp-price-amt">
                  <strong className={amount === 0 ? "" : hl}>
                    {amount === 0 ? "Free" : <PriceCount value={amount} prefix={sym} />}
                  </strong>
                  {amount > 0 && <span className={hl}>/{cycle === "monthly" ? "month" : "year"}</span>}
                </div>
                {cycle === "yearly" && p.price.yearly > 0 && (
                  <p className="lp-price-save">
                    <span className={hl}>
                      {saving > 0
                        ? <>Save <PriceCount value={saving} prefix={sym} duration={1.5} /> a year</>
                        : <>That is <PriceCount value={Math.round(p.price.yearly / 12)} prefix={sym} duration={1.5} /> a month</>}
                    </span>
                  </p>
                )}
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
            );
          })}
        </div>
        <p className="lp-price-foot">All plans include GST invoices, PDF and WhatsApp sharing, customer management and a guided setup with demo data. <Link to="/billing">See full plan details</Link></p>
      </div>
    </section>
  );
};

export default Pricing;

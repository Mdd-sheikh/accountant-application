import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Billing.css";
import { Context } from "../../context/Context";
import Modal from "../components/Modal";
import useCheckout from "./useCheckout";
import CouponBox, { useCoupon } from "./CouponBox";
import CurrencySwitch from "../../components/CurrencySwitch";
import { currencySymbol } from "../../utils/format";
import { PLAN_ORDER, planFeatures, bestYearlySaving, yearlySavingFor } from "../../utils/planBus";
import { formatDate } from "../../utils/format";

/**
 * The popup people see when they hit a limit. Appears automatically (any 402 from the
 * server opens it) and whenever the app calls openUpgrade().
 */
const UpgradeModal = () => {
  const { upgrade, closeUpgrade, planInfo, plans, currency } = useContext(Context);
  const sym = currencySymbol(currency);
  const navigate = useNavigate();
  const [cycle, setCycle] = useState("monthly");
  const { start, busy } = useCheckout({ onPaid: closeUpgrade });
  const coupon = useCoupon(plans, cycle);

  const data = upgrade.data || {};
  useEffect(() => { if (upgrade.open) { setCycle("monthly"); coupon.clear(); } }, [upgrade.open]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = planInfo?.plan || data.plan || "free";
  const higher = plans.filter((p) => p.key !== "free" && PLAN_ORDER.indexOf(p.key) > PLAN_ORDER.indexOf(current));
  const highlight = data.upgradeTo || planInfo?.suggested || higher[0]?.key;
  const canPay = planInfo ? planInfo.canPay !== false : true;
  const paymentsOn = planInfo ? planInfo.paymentsEnabled !== false : true;

  const limitHit = data.code === "PLAN_LIMIT";
  const title = limitHit ? "You've reached your plan limit" : data.code === "PLAN_FEATURE" ? "Upgrade to unlock this" : "Upgrade your plan";

  return (
    <Modal open={upgrade.open} onClose={closeUpgrade} title={title} width={760} zIndex={2500}>
      <div className="up">
        <div className="up-lead">
          <span className="up-ico"><i className={`fa-solid ${limitHit ? "fa-gauge-high" : "fa-rocket"}`} /></span>
          <div>
            <p>{data.message || "Choose a plan to keep working without limits."}</p>
            {limitHit && data.resetsOn && <small>Your invoice count resets on {formatDate(data.resetsOn)} — or upgrade now to continue immediately.</small>}
          </div>
        </div>

        {limitHit && data.limit != null && (
          <div className="up-meter" aria-label={`${data.used} of ${data.limit} invoices used`}>
            <div><i style={{ width: "100%" }} /></div>
            <span>{data.used} / {data.limit} invoices used</span>
          </div>
        )}

        {higher.length === 0 ? (
          <p className="up-note">You're on our highest plan. If you need more, please contact us.</p>
        ) : (
          <>
            <div className="up-toggle" role="tablist" aria-label="Billing period">
              <button role="tab" aria-selected={cycle === "monthly"} className={cycle === "monthly" ? "on" : ""} onClick={() => setCycle("monthly")}>Monthly</button>
              <button role="tab" aria-selected={cycle === "yearly"} className={cycle === "yearly" ? "on" : ""} onClick={() => setCycle("yearly")}>Yearly {bestYearlySaving(plans).pct > 0 && <em>Save up to {bestYearlySaving(plans).pct}%</em>}</button>
            </div>

            <CurrencySwitch />

            <div className={`up-plans n${higher.length}`}>
              {higher.map((p) => {
                const price = p.price[cycle];
                const off = coupon.results[p.key];
                const isBusy = busy === `${p.key}:${cycle}`;
                return (
                  <article key={p.key} className={`up-plan ${p.key === highlight ? "hl" : ""}`}>
                    {p.key === highlight && <span className="up-tag">Recommended</span>}
                    <h3>{p.name}</h3>
                    <div className="up-price">{off && !off.error && <s className="cp-was">{sym}{price}</s>}<b>{sym}{off && !off.error ? off.final : price}</b><span>/{cycle === "yearly" ? "year" : "month"}</span></div>
                    {off && !off.error && <small className="up-save">Coupon saves {sym}{off.discount}</small>}
                    {coupon.code && off?.error && <small className="cp-err">{off.error}</small>}
                    {cycle === "yearly" && yearlySavingFor(p) > 0 && <small className="up-save">Save {sym}{yearlySavingFor(p)} a year</small>}
                    <ul>{planFeatures(p).slice(0, 6).map((f) => <li key={f}><i className="fa-solid fa-check" />{f}</li>)}</ul>
                    <button className="ac-btn ac-btn-primary" disabled={!canPay || !paymentsOn || !!busy} onClick={() => start(p.key, cycle, coupon.codeFor(p.key))}>
                      {isBusy ? "Opening payment…" : `Upgrade to ${p.name}`}
                    </button>
                  </article>
                );
              })}
            </div>

            {canPay && paymentsOn && <CouponBox coupon={coupon} disabled={!!busy} />}
            {!canPay && <p className="up-note"><i className="fa-solid fa-circle-info" /> Only the account owner can change the plan. Please ask them to upgrade.</p>}
            {canPay && !paymentsOn && <p className="up-note"><i className="fa-solid fa-circle-info" /> Online payments are being set up. Please check back soon.</p>}
          </>
        )}

        <div className="up-foot">
          <button className="up-link" onClick={() => { closeUpgrade(); navigate("/503/billing"); }}>Compare all plans</button>
          <button className="up-link muted" onClick={closeUpgrade}>Maybe later</button>
        </div>
      </div>
    </Modal>
  );
};

export default UpgradeModal;

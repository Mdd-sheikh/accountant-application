import React, { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import "./Billing.css";
import { Context } from "../../context/Context";
import useCheckout from "./useCheckout";
import CouponBox, { useCoupon } from "./CouponBox";
import CurrencySwitch from "../../components/CurrencySwitch";
import { PLAN_ORDER, planFeatures, bestYearlySaving, yearlySavingFor } from "../../utils/planBus";
import { FEATURE_LABELS, FEATURE_MIN, planIncludes, planNameFor } from "../../utils/useFeature";
import { toast } from "react-toastify";
import { authHeaders, formatDate, formatMoney, currencySymbol } from "../../utils/format";
import useRole from "../../utils/useRole";

/**
 * The whole subscription experience in one place — used by the "Plan & billing" page
 * and by Settings → Subscription:
 *   your plan with its start date, expiry date and days left · usage · every plan with a Buy button · payment history
 */
const SubscriptionPanel = () => {
  const { API_URL, planInfo, planLoaded, plans, loadAllData, currency } = useContext(Context);
  const sym = currencySymbol(currency);
  const { isManager } = useRole();
  const [cycle, setCycle] = useState("monthly");
  const [history, setHistory] = useState([]);
  const [retrying, setRetrying] = useState(false);

  const loadHistory = useCallback(() => {
    if (!isManager || !planInfo) return;
    axios.get(`${API_URL}/billing/history`, authHeaders()).then((r) => setHistory(r.data.payments || [])).catch(() => {});
  }, [API_URL, isManager, planInfo]);
  useEffect(() => { loadHistory(); }, [loadHistory]);
  useEffect(() => { loadAllData(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const { start, busy } = useCheckout({ onPaid: () => { loadHistory(); coupon.clear(); } });
  const coupon = useCoupon(plans, cycle);

  // owner-only: asks the server whether Razorpay accepts its keys
  const [checking, setChecking] = useState(false);
  const checkSetup = async () => {
    setChecking(true);
    try {
      const { data } = await axios.get(`${API_URL}/billing/check`, authHeaders());
      if (data.mail) {
        if (data.mail.ok) toast.success("Email is working — payment receipts will be emailed.", { autoClose: 7000 });
        else toast.warn(data.mail.configured ? `Receipt emails will fail: ${data.mail.reason}` : "Receipt emails are off — set SMTP_HOST, SMTP_USER and SMTP_PASS on the server.", { autoClose: 15000 });
        if (data.ai) {
          if (data.ai.ok) toast.success(`AI is working (${data.ai.provider === "gemini" ? "Google Gemini" : "Claude"}, ${data.ai.model}) — Smart fill can read photos and PDFs.`, { autoClose: 8000 });
          else toast.warn(data.ai.configured ? `AI key problem (${data.ai.provider}): ${data.ai.reason}` : "Smart fill reads typed text only — add GEMINI_API_KEY (or ANTHROPIC_API_KEY) on the server to read photos and PDFs.", { autoClose: 15000 });
        }
        toast.info(data.whatsappConfigured ? "WhatsApp receipts are switched on." : "WhatsApp receipts are off (optional) — they need Meta WhatsApp Cloud API settings.", { autoClose: 7000 });
      }
      if (data.ok) toast.success(`Razorpay is connected (${data.mode} mode).${data.webhookSecretSet ? "" : " Tip: add RAZORPAY_WEBHOOK_SECRET so payments are confirmed even if a customer closes the tab."}`, { autoClose: 9000 });
      else toast.error(data.configured ? `Razorpay rejected the server's keys (${data.reason}). Check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the server settings — they must be a matching pair.` : data.reason, { autoClose: 15000 });
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not run the check. Is the server up to date?");
    } finally { setChecking(false); }
  };

  const retry = async () => { setRetrying(true); await loadAllData(); setRetrying(false); };

  const current = planInfo?.plan || "free";
  const endedName = planInfo?.endedPlan ? (plans.find((p) => p.key === planInfo.endedPlan)?.name || planInfo.endedPlan) : "";
  const canPay = !!planInfo && planInfo.canPay !== false;
  const paymentsOn = !!planInfo?.paymentsEnabled;
  const inv = planInfo?.invoices;
  const pct = inv?.limit ? Math.min(100, Math.round((inv.used / inv.limit) * 100)) : 0;

  // how far through the paid period we are
  const timePct = planInfo?.periodStart && planInfo?.periodEnd
    ? Math.min(100, Math.max(0, ((Date.now() - new Date(planInfo.periodStart)) / (new Date(planInfo.periodEnd) - new Date(planInfo.periodStart))) * 100))
    : 0;

  return (
    <div className="bl">
      {/* ================= your subscription ================= */}
      {!planInfo ? (
        <section className="ac-card bl-down">
          <i className="fa-solid fa-plug-circle-xmark" />
          <h2>{planLoaded ? "We couldn't load your subscription" : "Loading your subscription…"}</h2>
          {planLoaded && (
            <>
              <p>The billing service didn't answer. This usually means the server is running an older version of Bookwisely, or it can't be reached right now. You can still look at the plans below.</p>
              <button className="ac-btn ac-btn-primary" onClick={retry} disabled={retrying}><i className={`fa-solid fa-rotate ${retrying ? "fa-spin" : ""}`} /> {retrying ? "Checking…" : "Try again"}</button>
              <details>
                <summary>Technical details</summary>
                <p>The app is connected to <code>{API_URL}</code> and asked for <code>/billing/status</code>. For plans to work, that server must run the latest backend (with your Razorpay keys). Developing locally? Start the backend and set <code>VITE_API_URL=http://localhost:5000/api</code> in <code>frontend/accountant/.env.local</code>, then restart the frontend.</p>
              </details>
            </>
          )}
        </section>
      ) : (
        <section className="ac-card bl-current">
          <div className="bl-current-head">
            <div>
              <span className="bl-label">Your subscription</span>
              <h2>
                {planInfo.expired && endedName ? endedName : planInfo.planName}
                {planInfo.active && <span className="ac-badge ac-badge-green">Active</span>}
                {planInfo.expired && <span className="ac-badge ac-badge-red">Expired</span>}
                {!planInfo.active && !planInfo.expired && <span className="ac-badge ac-badge-grey">Free forever</span>}
              </h2>
              {planInfo.active && <p>{planInfo.cycle === "yearly" ? "Yearly" : "Monthly"} plan · paid through Razorpay</p>}
              {!planInfo.active && !planInfo.expired && <p>No payment and no expiry. Upgrade any time to create more invoices and unlock team members and recurring invoices.</p>}
            </div>
            {!planInfo.enforced && <span className="bl-soft"><i className="fa-solid fa-circle-info" /> Limits are not switched on yet, so everything is currently unlimited.</span>}
          </div>

          {/* start date / expiry date / days left */}
          {(planInfo.active || planInfo.expired) && (
            <div className="sb-dates">
              <div>
                <span>Subscribed on</span>
                <b>{planInfo.periodStart ? formatDate(planInfo.periodStart) : planInfo.lastPayment ? formatDate(planInfo.lastPayment.paidAt) : "—"}</b>
              </div>
              <div className={planInfo.expired ? "bad" : planInfo.daysLeft <= 7 ? "warn" : ""}>
                <span>{planInfo.expired ? "Expired on" : "Expires on"}</span>
                <b>{formatDate(planInfo.expired ? planInfo.endedOn : planInfo.periodEnd)}</b>
              </div>
              <div className={planInfo.expired ? "bad" : planInfo.daysLeft <= 7 ? "warn" : ""}>
                <span>Time left</span>
                <b>{planInfo.expired ? "0 days" : `${planInfo.daysLeft} day${planInfo.daysLeft === 1 ? "" : "s"}`}</b>
              </div>
              {planInfo.lastPayment && (
                <div>
                  <span>Last payment</span>
                  <b>{formatMoney(planInfo.lastPayment.amount, planInfo.lastPayment.currency)}</b>
                  <small>{formatDate(planInfo.lastPayment.paidAt)}</small>
                  <a className="up-link" target="_blank" rel="noopener noreferrer"
                    href={`https://wa.me/?text=${encodeURIComponent(`Bookwisely ${planInfo.planName} plan: payment of ${formatMoney(planInfo.lastPayment.amount, planInfo.lastPayment.currency)} received on ${formatDate(planInfo.lastPayment.paidAt)}. Valid until ${formatDate(planInfo.periodEnd)}.`)}`}>
                    <i className="fa-brands fa-whatsapp" /> Share receipt
                  </a>
                </div>
              )}
            </div>
          )}

          {planInfo.active && (
            <div className="sb-time" aria-hidden="true">
              <div className="bl-bar"><i className={planInfo.daysLeft <= 7 ? "warn" : ""} style={{ width: `${timePct}%` }} /></div>
              <div><span>{formatDate(planInfo.periodStart)}</span><span>{formatDate(planInfo.periodEnd)}</span></div>
            </div>
          )}

          {planInfo.expired && <p className="sb-alert bad"><i className="fa-solid fa-circle-exclamation" /> Your {endedName || "paid"} plan ended on {formatDate(planInfo.endedOn)}, so the Free limits apply again. Renew below to continue.</p>}
          {planInfo.active && planInfo.daysLeft <= 7 && <p className="sb-alert warn"><i className="fa-solid fa-clock" /> Your plan ends in {planInfo.daysLeft} day{planInfo.daysLeft === 1 ? "" : "s"}. Renew below — the extra time is added after your current end date, so nothing is lost.</p>}

          <div className="bl-usage">
            <div>
              <div className="bl-usage-top"><b>Invoices</b><span>{inv.used}{inv.limit != null ? ` / ${inv.limit}` : ""} {inv.period === "month" ? "this month" : inv.limit != null ? "used" : "created"}</span></div>
              <div className="bl-bar"><i className={inv.limit == null ? "unl" : pct >= 100 ? "full" : pct >= 80 ? "warn" : ""} style={{ width: inv.limit == null ? "100%" : `${pct}%` }} /></div>
              <small>{inv.limit == null ? "Unlimited on your plan" : inv.remaining === 0 ? "Limit reached" : `${inv.remaining} left${inv.resetsOn ? ` · resets ${formatDate(inv.resetsOn)}` : ""}`}</small>
            </div>
            <div>
              <div className="bl-usage-top"><b>Team members</b><span>{planInfo.team.used} / {planInfo.team.limit}</span></div>
              <div className="bl-bar"><i style={{ width: planInfo.team.limit ? `${Math.min(100, (planInfo.team.used / planInfo.team.limit) * 100)}%` : "0%" }} /></div>
              <small>{planInfo.team.limit === 0 ? "Not included in Free" : `${Math.max(0, planInfo.team.limit - planInfo.team.used)} seats left`}</small>
            </div>
            <div>
              <div className="bl-usage-top"><b>Recurring invoices</b><span>{planInfo.features.recurring ? "Included" : "Not included"}</span></div>
              <div className="bl-bar"><i className={planInfo.features.recurring ? "unl" : ""} style={{ width: planInfo.features.recurring ? "100%" : "0%" }} /></div>
              <small>{planInfo.features.recurring ? "Bill retainers automatically" : "Upgrade to automate billing"}</small>
            </div>
          </div>

          <h3 className="bl-tools-title">Tools in your plan</h3>
          <ul className="bl-tools">
            {Object.keys(FEATURE_MIN).map((k) => {
              const on = planIncludes(planInfo, k);
              return (
                <li key={k} className={on ? "on" : ""}>
                  <i className={`fa-solid ${on ? "fa-circle-check" : "fa-lock"}`} />
                  <span>{FEATURE_LABELS[k]}</span>
                  {!on && <em>{planNameFor(k)}</em>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* ================= choose & buy ================= */}
      <div className="sb-choose">
        <h2>{planInfo?.active ? "Change or renew your plan" : "Choose a plan"}</h2>
        <div className="up-toggle" role="tablist" aria-label="Billing period">
          <button role="tab" aria-selected={cycle === "monthly"} className={cycle === "monthly" ? "on" : ""} onClick={() => setCycle("monthly")}>Monthly</button>
          <button role="tab" aria-selected={cycle === "yearly"} className={cycle === "yearly" ? "on" : ""} onClick={() => setCycle("yearly")}>Yearly {bestYearlySaving(plans).pct > 0 && <em>Save up to {bestYearlySaving(plans).pct}%</em>}</button>
        </div>
      </div>

      <CurrencySwitch />
      {planInfo && canPay && paymentsOn && <CouponBox coupon={coupon} disabled={!!busy} />}

      <div className="bl-plans">
        {plans.map((p) => {
          const isCurrent = !!planInfo && p.key === current && (p.key === "free" || planInfo.active);
          const lower = !!planInfo && planInfo.active && PLAN_ORDER.indexOf(p.key) < PLAN_ORDER.indexOf(current);
          const price = p.price[cycle];
          const off = coupon.results[p.key];
          const hasOff = !!off && !off.error;
          const payPrice = hasOff ? off.final : price;
          const key = `${p.key}:${cycle}`;
          return (
            <article key={p.key} className={`bl-plan ${p.key === "standard" ? "pop" : ""} ${isCurrent ? "cur" : ""}`}>
              {p.key === "standard" && <span className="up-tag">Most popular</span>}
              {isCurrent && <span className="bl-cur-tag">Your plan</span>}
              <h3>{p.name}</h3>
              <div className="up-price">{hasOff && <s className="cp-was">{sym}{price}</s>}<b>{price === 0 ? "Free" : `${sym}${payPrice}`}</b>{price > 0 && <span>/{cycle === "yearly" ? "year" : "month"}</span>}</div>
              {hasOff && <small className="bl-save">Coupon {coupon.code} saves {sym}{off.discount}</small>}
              {coupon.code && off?.error && <small className="cp-err">{off.error}</small>}
              {price > 0 && cycle === "yearly" && (yearlySavingFor(p) > 0 ? <small className="bl-save">{sym}{yearlySavingFor(p)} saved vs paying monthly</small> : <small className="bl-save">{sym}{Math.round(price / 12)} a month, billed once a year</small>)}
              <ul>{planFeatures(p).map((f) => <li key={f}><i className="fa-solid fa-check" />{f}</li>)}</ul>
              {p.key === "free" ? (
                <button className="ac-btn ac-btn-ghost" disabled>{isCurrent ? "Your current plan" : "Included for everyone"}</button>
              ) : (
                <button className={`ac-btn ${isCurrent ? "ac-btn-ghost" : "ac-btn-primary"}`} disabled={!canPay || !paymentsOn || !!busy || lower} onClick={() => start(p.key, cycle, coupon.codeFor(p.key))}>
                  {busy === key ? "Opening payment…"
                    : !planInfo ? "Unavailable right now"
                    : isCurrent ? `Renew ${p.name} · ${sym}${payPrice}`
                    : lower ? "Included in your plan"
                    : `Buy ${p.name} · ${sym}${payPrice}`}
                </button>
              )}
            </article>
          );
        })}
      </div>

      {planInfo && !canPay && <p className="bl-note"><i className="fa-solid fa-circle-info" /> Only the account owner can buy or change the plan.</p>}
      {planInfo && canPay && !paymentsOn && <p className="bl-note"><i className="fa-solid fa-circle-info" /> Online payments aren't switched on yet. Plans can be bought once the payment gateway is connected.</p>}
      {planInfo && canPay && (
        <p className="bl-note">
          <button className="up-link" onClick={checkSetup} disabled={checking}><i className="fa-solid fa-stethoscope" /> {checking ? "Checking…" : "Check payment setup"}</button>
        </p>
      )}
      {planInfo && paymentsOn && <p className="bl-note"><i className="fa-solid fa-lock" /> Payments are processed securely by Razorpay — UPI, cards, net banking and wallets. Your card details never touch our servers. Buying takes effect immediately and your expiry date is shown above.</p>}

      {/* ================= history ================= */}
      {isManager && planInfo && (
        <section className="ac-card">
          <div className="ac-card-head"><h2>Payment history</h2></div>
          <div className="ac-table-wrap">
            <table className="ac-table stack">
              <thead><tr><th>Date</th><th>Plan</th><th>Period</th><th>Payment ID</th><th className="num">Amount</th></tr></thead>
              <tbody>
                {history.length === 0 ? (
                  <tr><td colSpan="5"><div className="ac-empty"><i className="fa-solid fa-receipt" /><strong>No payments yet</strong><p>Your plan payments will be listed here.</p></div></td></tr>
                ) : history.map((h) => (
                  <tr key={h.paymentId || h.orderId}>
                    <td data-label="Date">{formatDate(h.paidAt)}</td>
                    <td data-label="Plan" className="strong">{h.plan[0].toUpperCase() + h.plan.slice(1)}</td>
                    <td data-label="Period">{h.cycle === "yearly" ? "1 year" : "1 month"}</td>
                    <td data-label="Payment ID"><code>{h.paymentId}</code></td>
                    <td data-label="Amount" className="num strong">{formatMoney(h.amount, h.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};

export default SubscriptionPanel;

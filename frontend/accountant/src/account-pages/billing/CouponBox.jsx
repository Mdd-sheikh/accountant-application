import React, { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { Context } from "../../context/Context";
import { apiError, authHeaders } from "../../utils/format";

/**
 * Coupon state for a checkout screen. `apply()` checks the code against every paid plan for the chosen
 * billing period, so each plan card can show its own discounted price. The server re-checks the code
 * when the order is created; the price shown here is only a preview.
 */
export const useCoupon = (plans, cycle) => {
  const { API_URL, currency } = useContext(Context);
  const [input, setInput] = useState("");
  const [code, setCode] = useState("");           // the code that was applied
  const [results, setResults] = useState({});     // plan key -> { final, discount } | { error }
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const paid = plans.filter((p) => p.key !== "free").map((p) => p.key);

  const check = useCallback(async (c) => {
    const out = {};
    await Promise.all(paid.map(async (plan) => {
      try {
        const { data } = await axios.post(`${API_URL}/billing/coupon`, { code: c, plan, cycle, currency }, authHeaders());
        out[plan] = { final: data.final, discount: data.discount, description: data.description };
      } catch (err) { out[plan] = { error: apiError(err, "Could not check the coupon") }; }
    }));
    return out;
  }, [API_URL, cycle, currency, paid.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  const apply = async () => {
    const c = input.trim().toUpperCase();
    if (!c) return;
    setBusy(true); setMessage("");
    const out = await check(c);
    setBusy(false);
    const ok = Object.values(out).find((r) => !r.error);
    if (!ok) { setCode(""); setResults({}); setMessage(Object.values(out)[0]?.error || "This coupon is not valid"); return; }
    setCode(c); setResults(out); setMessage(ok.description || "");
  };

  const clear = () => { setCode(""); setResults({}); setInput(""); setMessage(""); };

  // the billing period changed: check the applied code again for the new prices
  useEffect(() => {
    if (!code) return undefined;
    let alive = true;
    check(code).then((out) => alive && setResults(out));
    return () => { alive = false; };
  }, [cycle, currency]); // eslint-disable-line react-hooks/exhaustive-deps

  /** The code to send with an order for this plan (only when it really applies to it). */
  const codeFor = (plan) => (code && results[plan] && !results[plan].error ? code : undefined);

  return { input, setInput, code, results, busy, message, apply, clear, codeFor };
};

/** The "Have a coupon?" input row. */
const CouponBox = ({ coupon, disabled }) => {
  const { input, setInput, code, busy, message, apply, clear } = coupon;
  return (
    <div className="cp-box">
      {code ? (
        <p className="cp-ok"><i className="fa-solid fa-ticket" /> <b>{code}</b> applied{message ? ` — ${message}` : ""} <button type="button" className="up-link" onClick={clear}>Remove</button></p>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); apply(); }} className="cp-form">
          <input value={input} onChange={(e) => setInput(e.target.value.toUpperCase())} placeholder="Have a coupon code?" aria-label="Coupon code" maxLength={20} disabled={disabled || busy} />
          <button type="submit" className="ac-btn ac-btn-ghost" disabled={disabled || busy || !input.trim()}>{busy ? "Checking…" : "Apply"}</button>
        </form>
      )}
      {!code && message && <p className="cp-err" role="alert">{message}</p>}
    </div>
  );
};

export default CouponBox;

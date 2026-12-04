import React, { useEffect, useState } from "react";
import api, { errorText } from "../api";
import { ErrorNote, Modal, Skeleton, useLoad, useToast } from "../components/ui";
import { money } from "../format";

const LABEL = { free: "Free", standard: "Standard", premium: "Premium" };

/** Prices, limits and which plan unlocks which tool. Changes go live within a minute, with no deploy. */
const Plans = () => {
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(() => api.get("/plans").then((r) => r.data), []);
  const [plans, setPlans] = useState(null);
  const [min, setMin] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!data) return;
    const p = JSON.parse(JSON.stringify(data.plans));
    Object.values(p).forEach((x) => { x.unlimited = x.invoiceLimit === null; });
    setPlans(p); setMin({ ...data.featureMin });
  }, [data]);

  if (error) return <ErrorNote text={error} onRetry={reload} />;
  if (loading || !plans || !min) return <Skeleton n={4} h={160} />;

  const set = (key, path, value) => setPlans((p) => {
    const n = { ...p, [key]: { ...p[key] } };
    if (path.startsWith("price.")) n[key].price = { ...n[key].price, [path.slice(6)]: value };
    else if (path.startsWith("priceUsd.")) n[key].priceUsd = { ...n[key].priceUsd, [path.slice(9)]: value };
    else n[key][path] = value;
    return n;
  });

  const dirty = JSON.stringify({ plans: Object.fromEntries(Object.entries(plans).map(([k, v]) => [k, { ...v, unlimited: undefined }])), min }) !==
    JSON.stringify({ plans: Object.fromEntries(Object.entries(data.plans).map(([k, v]) => [k, { ...v }])), min: data.featureMin });

  const save = async () => {
    const body = { plans: {}, featureMin: min };
    for (const [k, v] of Object.entries(plans)) {
      body.plans[k] = { price: { monthly: Number(v.price.monthly), yearly: Number(v.price.yearly) }, priceUsd: { monthly: Number(v.priceUsd?.monthly || 0), yearly: Number(v.priceUsd?.yearly || 0) }, invoiceLimit: v.unlimited ? null : Number(v.invoiceLimit), teamMembers: Number(v.teamMembers), recurring: !!v.recurring, ai: !!v.ai, voice: !!v.voice };
    }
    setBusy(true);
    try { await api.put("/plans", body); toast("Saved. It goes live for everyone within a minute."); reload(); }
    catch (err) { toast(errorText(err), "err"); } finally { setBusy(false); }
  };
  const reset = async () => {
    setBusy(true);
    try { await api.post("/plans/reset"); toast("Plans are back to their defaults"); setConfirmReset(false); reload(); }
    catch (err) { toast(errorText(err), "err"); } finally { setBusy(false); }
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Plans & features</h1><p>Change prices, limits and what each plan includes. Nothing here needs a code change or a deploy.</p></div>
        <div className="row"><button className="btn" onClick={() => setConfirmReset(true)} disabled={busy}>Reset to defaults</button><button className="btn btn-primary" onClick={save} disabled={busy || !dirty}>{busy ? "Saving…" : "Save changes"}</button></div>
      </div>
      <div className="alert"><i className="fa-solid fa-circle-info" /><div className="small">Existing subscribers keep what they paid for until it ends. New prices apply to the next purchase or renewal. The website's pricing page reads these values too. Customers in India pay the rupee price. Customers outside India pay the US$ price by international card (Razorpay International must be switched on in your Razorpay account).</div></div>

      <div className="grid g3">
        {["free", "standard", "premium"].map((k) => {
          const p = plans[k];
          const save = Math.max(0, p.price.monthly * 12 - p.price.yearly);
          return (
            <div key={k} className="card">
              <div className="card-head"><h2>{LABEL[k]}</h2><span className="badge">{k === "free" ? "always free" : save > 0 ? `yearly saves ${money(save)}` : "yearly = 12 months"}</span></div>
              <div className="form-grid">
                <div className="field"><label htmlFor={`${k}-m`}>Monthly price (₹)</label><input id={`${k}-m`} className="input" type="number" min="0" inputMode="numeric" disabled={k === "free"} value={p.price.monthly} onChange={(e) => set(k, "price.monthly", e.target.value)} /></div>
                <div className="field"><label htmlFor={`${k}-y`}>Yearly price (₹)</label><input id={`${k}-y`} className="input" type="number" min="0" inputMode="numeric" disabled={k === "free"} value={p.price.yearly} onChange={(e) => set(k, "price.yearly", e.target.value)} /></div>
                <div className="field"><label htmlFor={`${k}-mu`}>Monthly price, outside India (US$)</label><input id={`${k}-mu`} className="input" type="number" min="1" inputMode="numeric" disabled={k === "free"} value={p.priceUsd?.monthly ?? 0} onChange={(e) => set(k, "priceUsd.monthly", e.target.value)} /></div>
                <div className="field"><label htmlFor={`${k}-yu`}>Yearly price, outside India (US$)</label><input id={`${k}-yu`} className="input" type="number" min="1" inputMode="numeric" disabled={k === "free"} value={p.priceUsd?.yearly ?? 0} onChange={(e) => set(k, "priceUsd.yearly", e.target.value)} /></div>
                <div className="field"><label htmlFor={`${k}-i`}>Invoice limit</label><input id={`${k}-i`} className="input" type="number" min="1" disabled={p.unlimited} value={p.unlimited ? "" : p.invoiceLimit} placeholder={p.unlimited ? "Unlimited" : ""} onChange={(e) => set(k, "invoiceLimit", e.target.value)} />
                  <label className="check"><input type="checkbox" checked={p.unlimited} onChange={(e) => { set(k, "unlimited", e.target.checked); if (!e.target.checked && !p.invoiceLimit) set(k, "invoiceLimit", 10); }} /> Unlimited</label></div>
                <div className="field"><label htmlFor={`${k}-t`}>Team members</label><input id={`${k}-t`} className="input" type="number" min="0" value={p.teamMembers} onChange={(e) => set(k, "teamMembers", e.target.value)} /></div>
              </div>
              <div className="grid" style={{ gap: 0, marginTop: 8 }}>
                {[["recurring", "Recurring invoices"], ["ai", "Invoice from message / photo (AI)"], ["voice", "Invoice by voice"]].map(([f, l]) => (
                  <label key={f} className="check"><input type="checkbox" checked={!!p[f]} onChange={(e) => set(k, f, e.target.checked)} /> {l}</label>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="card-head"><h2>Which plan unlocks each tool</h2><p>Pick the lowest plan that includes it. Lower plans see a lock.</p></div>
        <div className="table-wrap"><table className="stack">
          <thead><tr><th>Tool</th><th>Lowest plan</th></tr></thead>
          <tbody>{data.features.map((f) => (
            <tr key={f.key}><td><b>{f.label}</b></td>
              <td data-label="Lowest plan"><select className="select" style={{ maxWidth: 220 }} value={min[f.key]} onChange={(e) => setMin({ ...min, [f.key]: e.target.value })} aria-label={`Lowest plan for ${f.label}`}>
                {data.order.map((o) => <option key={o} value={o}>{LABEL[o]}{o === data.defaultFeatureMin[f.key] ? " (default)" : ""}</option>)}</select></td></tr>
          ))}</tbody></table></div>
      </div>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset plans to the defaults?"
        footer={<><button className="btn" onClick={() => setConfirmReset(false)}>Keep my changes</button><button className="btn btn-primary" onClick={reset} disabled={busy}>Reset</button></>}>
        <p>Prices, limits and tool locks go back to the values built into the app. You can change them again at any time.</p>
      </Modal>
    </>
  );
};

export default Plans;

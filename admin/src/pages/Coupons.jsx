import React, { useState } from "react";
import api, { errorText } from "../api";
import { Empty, ErrorNote, Modal, Skeleton, useLoad, useToast } from "../components/ui";
import { date, money, num } from "../format";

const BLANK = {
  code: "", description: "", type: "percent", value: "", valueUsd: "", maxDiscount: "", maxUses: "", perUserLimit: 1,
  plans: [], cycles: [], validFrom: "", validUntil: "", active: true,
};

const dayInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");
const toForm = (c) => ({
  ...BLANK, ...c,
  maxDiscount: c.maxDiscount ?? "", valueUsd: c.valueUsd ?? "", maxUses: c.maxUses ?? "", perUserLimit: c.perUserLimit ?? 0,
  validFrom: dayInput(c.validFrom), validUntil: dayInput(c.validUntil),
});
const offText = (c) => (c.type === "percent" ? `${c.value}% off${c.maxDiscount ? ` (up to ${money(c.maxDiscount)})` : ""}` : `${money(c.value)} off${c.valueUsd ? ` (US$${c.valueUsd} for dollar payments)` : ""}`);
const status = (c) => {
  const now = Date.now();
  if (!c.active) return ["Off", "soft"];
  if (c.validUntil && new Date(c.validUntil).getTime() < now) return ["Expired", "soft"];
  if (c.validFrom && new Date(c.validFrom).getTime() > now) return ["Scheduled", "line"];
  if (c.maxUses !== null && c.usedCount >= c.maxUses) return ["Used up", "soft"];
  return ["Live", "solid"];
};

/** Create, change, switch off and delete discount coupons customers can use at checkout. */
const Coupons = () => {
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(() => api.get("/coupons").then((r) => r.data.coupons), []);
  const [form, setForm] = useState(null);          // the coupon being added or edited
  const [editing, setEditing] = useState(null);    // its id, when editing
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  if (error) return <ErrorNote text={error} onRetry={reload} />;
  if (loading && !data) return <Skeleton n={4} h={70} />;

  const open = (c) => { setEditing(c?._id || null); setForm(c ? toForm(c) : { ...BLANK }); };
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (k, v) => setForm((f) => ({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] }));

  const save = async () => {
    setBusy(true);
    try {
      const body = { ...form, validFrom: form.validFrom || null, validUntil: form.validUntil || null };
      if (editing) await api.put(`/coupons/${editing}`, body); else await api.post("/coupons", body);
      toast(editing ? "Coupon saved" : "Coupon added");
      setForm(null); reload();
    } catch (err) { toast(errorText(err), "err"); } finally { setBusy(false); }
  };

  const flip = async (c) => {
    try { await api.put(`/coupons/${c._id}`, { ...toForm(c), validFrom: c.validFrom || null, validUntil: c.validUntil || null, active: !c.active }); toast(c.active ? "Coupon turned off" : "Coupon turned on"); reload(); }
    catch (err) { toast(errorText(err), "err"); }
  };

  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/coupons/${del._id}`); toast("Coupon deleted"); setDel(null); reload(); }
    catch (err) { toast(errorText(err), "err"); } finally { setBusy(false); }
  };

  const list = data || [];

  return (
    <>
      <div className="page-head">
        <div><h1>Coupons</h1><p>Create discount codes for Standard and Premium. Customers enter them at checkout and see the new price before paying.</p></div>
        <button className="btn btn-primary" onClick={() => open(null)}><i className="fa-solid fa-plus" /> Add coupon</button>
      </div>

      <div className="card">
        {list.length === 0 ? <Empty icon="fa-ticket" text="No coupons yet. Add your first one." /> : (
          <div className="table-wrap"><table className="stack">
            <thead><tr><th>Code</th><th>Discount</th><th>Applies to</th><th>Used</th><th>Valid</th><th>Status</th><th /></tr></thead>
            <tbody>{list.map((c) => {
              const [label, tone] = status(c);
              return (
                <tr key={c._id}>
                  <td><b>{c.code}</b>{c.description && <div className="small muted">{c.description}</div>}</td>
                  <td data-label="Discount">{offText(c)}</td>
                  <td data-label="Applies to">{(c.plans.length ? c.plans : ["standard", "premium"]).join(", ")} · {c.cycles.length ? c.cycles.join(", ") : "monthly, yearly"}</td>
                  <td data-label="Used">{num(c.usedCount)}{c.maxUses !== null ? ` / ${num(c.maxUses)}` : ""}</td>
                  <td data-label="Valid">{c.validFrom || c.validUntil ? `${c.validFrom ? date(c.validFrom) : "Now"} → ${c.validUntil ? date(c.validUntil) : "No end"}` : "Always"}</td>
                  <td data-label="Status"><span className={`badge ${tone}`}>{label}</span></td>
                  <td><div className="row">
                    <button className="btn btn-sm" onClick={() => open(c)}>Edit</button>
                    <button className="btn btn-sm" onClick={() => flip(c)}>{c.active ? "Turn off" : "Turn on"}</button>
                    <button className="btn btn-sm btn-danger" onClick={() => setDel(c)}>Delete</button>
                  </div></td>
                </tr>
              );
            })}</tbody></table></div>
        )}
      </div>

      <Modal open={!!form} onClose={() => !busy && setForm(null)} title={editing ? "Edit coupon" : "Add coupon"} width={620}
        footer={<><button className="btn" onClick={() => setForm(null)} disabled={busy}>Cancel</button><button className="btn btn-primary" onClick={save} disabled={busy || !form?.code || !form?.value}>{busy ? "Saving…" : "Save coupon"}</button></>}>
        {form && (
          <div className="grid" style={{ gap: 14 }}>
            <div className="form-grid">
              <div className="field"><label htmlFor="cp-code">Code</label><input id="cp-code" className="input" maxLength={20} value={form.code} onChange={(e) => set("code", e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))} placeholder="e.g. WELCOME20" /></div>
              <div className="field"><label htmlFor="cp-desc">Note (shown to the customer)</label><input id="cp-desc" className="input" maxLength={200} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="e.g. Launch offer" /></div>
              <div className="field"><label htmlFor="cp-type">Discount type</label>
                <select id="cp-type" className="select" value={form.type} onChange={(e) => set("type", e.target.value)}><option value="percent">Percentage (%)</option><option value="flat">Flat amount (₹)</option></select></div>
              <div className="field"><label htmlFor="cp-val">{form.type === "percent" ? "Percent off" : "Rupees off"}</label><input id="cp-val" className="input" type="number" min="1" max={form.type === "percent" ? 100 : undefined} inputMode="numeric" value={form.value} onChange={(e) => set("value", e.target.value)} /></div>
              {form.type === "flat" && <div className="field"><label htmlFor="cp-usd">Dollars off, outside India (US$, optional)</label><input id="cp-usd" className="input" type="number" min="1" inputMode="numeric" value={form.valueUsd} onChange={(e) => set("valueUsd", e.target.value)} placeholder="Not for dollar payments" /></div>}
              {form.type === "percent" && <div className="field"><label htmlFor="cp-max">Maximum discount (₹, optional)</label><input id="cp-max" className="input" type="number" min="1" inputMode="numeric" value={form.maxDiscount} onChange={(e) => set("maxDiscount", e.target.value)} placeholder="No cap" /></div>}
              <div className="field"><label htmlFor="cp-uses">Total uses (optional)</label><input id="cp-uses" className="input" type="number" min="1" inputMode="numeric" value={form.maxUses} onChange={(e) => set("maxUses", e.target.value)} placeholder="Unlimited" /></div>
              <div className="field"><label htmlFor="cp-per">Uses per account (0 = unlimited)</label><input id="cp-per" className="input" type="number" min="0" inputMode="numeric" value={form.perUserLimit} onChange={(e) => set("perUserLimit", e.target.value)} /></div>
              <div className="field"><label htmlFor="cp-from">Starts (optional)</label><input id="cp-from" className="input" type="date" value={form.validFrom} onChange={(e) => set("validFrom", e.target.value)} /></div>
              <div className="field"><label htmlFor="cp-until">Ends (optional)</label><input id="cp-until" className="input" type="date" value={form.validUntil} onChange={(e) => set("validUntil", e.target.value)} /></div>
            </div>
            <div>
              <p className="small muted" style={{ marginBottom: 4 }}>Works on (leave all unticked for every plan and billing period)</p>
              <div className="row" style={{ gap: 18 }}>
                {["standard", "premium"].map((p) => <label key={p} className="check"><input type="checkbox" checked={form.plans.includes(p)} onChange={() => toggle("plans", p)} /> {p[0].toUpperCase() + p.slice(1)}</label>)}
                {["monthly", "yearly"].map((c) => <label key={c} className="check"><input type="checkbox" checked={form.cycles.includes(c)} onChange={() => toggle("cycles", c)} /> {c[0].toUpperCase() + c.slice(1)}</label>)}
              </div>
            </div>
            <label className="check"><input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} /> Coupon is on</label>
            <p className="small muted">The price can never go below ₹1 (or $1). A use is counted when a payment succeeds. A percentage coupon works in both currencies; a flat coupon works on dollar payments only if you set a dollar amount.</p>
          </div>
        )}
      </Modal>

      <Modal open={!!del} onClose={() => !busy && setDel(null)} title="Delete this coupon?"
        footer={<><button className="btn" onClick={() => setDel(null)} disabled={busy}>Keep it</button><button className="btn btn-primary" onClick={remove} disabled={busy}>{busy ? "Deleting…" : "Delete"}</button></>}>
        {del && <p>The code <b>{del.code}</b> will stop working straight away. Past payments that used it are not affected. To pause it instead, use “Turn off”.</p>}
      </Modal>
    </>
  );
};

export default Coupons;

import React, { useEffect, useState } from "react";
import api, { errorText } from "../api";
import { Empty, ErrorNote, Modal, Pager, Skeleton, Stat, useDebounced, useLoad, useToast } from "../components/ui";
import { date, dateTime, money2, num } from "../format";

const TABS = [["applications", "Applications"], ["partners", "Partners"], ["payouts", "Payouts"], ["settings", "Rules"]];
const TONE = { pending: ["Waiting", "line"], approved: ["Approved", "solid"], rejected: ["Rejected", "soft"], suspended: ["Paused", "soft"] };
const CTONE = { pending: ["On hold / ready", "line"], in_payout: ["In payout", ""], paid: ["Paid", "solid"], reversed: ["Reversed", "soft"] };

const Status = ({ s }) => { const [l, t] = TONE[s] || [s, "soft"]; return <span className={`badge ${t}`}>{l}</span>; };

/** Asks for a short written reason (or a bank reference) before doing something that cannot be undone quietly. */
const Ask = ({ ask, onClose, busy, onSubmit }) => {
  const [v, setV] = useState("");
  useEffect(() => setV(""), [ask]);
  if (!ask) return null;
  return (
    <Modal open onClose={() => !busy && onClose()} title={ask.title} width={480}
      footer={<><button className="btn" onClick={onClose} disabled={busy}>Cancel</button><button className={`btn ${ask.danger ? "btn-danger" : "btn-primary"}`} disabled={busy || v.trim().length < (ask.min || 3)} onClick={() => onSubmit(v.trim())}>{busy ? "Please wait…" : ask.button}</button></>}>
      <p className="small muted" style={{ marginBottom: 10 }}>{ask.text}</p>
      <div className="field"><label htmlFor="ask-v">{ask.label}</label><input id="ask-v" className="input" value={v} maxLength={ask.max || 300} onChange={(e) => setV(e.target.value)} autoFocus /></div>
    </Modal>
  );
};

// ───────────────────────── one partner ─────────────────────────
const PartnerDrawer = ({ id, onClose, onChanged }) => {
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(() => api.get(`/partners/${id}`).then((r) => r.data), [id]);
  const [ask, setAsk] = useState(null);
  const [busy, setBusy] = useState(false);
  const [rate, setRate] = useState(null);

  const act = async (fn, okText) => {
    setBusy(true);
    try { const r = await fn(); toast(r?.data?.message || okText); setAsk(null); reload(); onChanged(); }
    catch (err) { toast(errorText(err), "err"); } finally { setBusy(false); }
  };
  const p = data?.partner;

  return (
    <Modal open onClose={onClose} title={p ? p.name : "Partner"} drawer>
      {error ? <ErrorNote text={error} onRetry={reload} /> : loading && !data ? <Skeleton n={5} h={40} /> : (
        <div className="grid" style={{ gap: 18, gridTemplateColumns: "minmax(0, 1fr)" }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div><Status s={p.status} /> {p.code && <b style={{ marginLeft: 8, letterSpacing: ".04em" }}>{p.code}</b>}</div>
            <div className="row">
              {["pending", "rejected"].includes(p.status) && <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => act(() => api.put(`/partners/${id}/approve`), "Approved")}>Approve</button>}
              {p.status === "pending" && <button className="btn btn-danger btn-sm" onClick={() => setAsk({ title: "Reject application", text: "The partner will see this reason and get an email.", label: "Reason", button: "Reject", danger: true, run: (v) => api.put(`/partners/${id}/reject`, { reason: v }) })}>Reject</button>}
              {p.status === "approved" && <button className="btn btn-danger btn-sm" onClick={() => setAsk({ title: "Pause this partner", text: "They keep their link, but new sign-ups earn nothing and payouts stop until you restore them.", label: "Reason", button: "Pause partner", danger: true, run: (v) => api.put(`/partners/${id}/suspend`, { reason: v }) })}>Pause</button>}
              {p.status === "suspended" && <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => act(() => api.put(`/partners/${id}/unsuspend`), "Restored")}>Restore</button>}
            </div>
          </div>

          <div className="card" style={{ boxShadow: "none" }}>
            <div className="form-grid small">
              <div><span className="muted">Email</span><br /><b>{p.email}</b></div>
              <div><span className="muted">Mobile</span><br /><b>{p.phone || "—"}</b></div>
              <div><span className="muted">Applied</span><br />{date(p.createdAt)}</div>
              <div><span className="muted">Link visits</span><br />{num(p.clicks)}</div>
              <div style={{ gridColumn: "1 / -1" }}><span className="muted">How they will promote</span><br />{p.channel || "—"}</div>
              {p.link && <div style={{ gridColumn: "1 / -1" }}><span className="muted">Their page</span><br /><a href={p.link} target="_blank" rel="noopener noreferrer">{p.link}</a></div>}
              {p.rejectionReason && <div style={{ gridColumn: "1 / -1" }}><span className="muted">Rejected because</span><br />{p.rejectionReason}</div>}
              {p.suspendedReason && <div style={{ gridColumn: "1 / -1" }}><span className="muted">Paused because</span><br />{p.suspendedReason}</div>}
              <div style={{ gridColumn: "1 / -1" }}><span className="muted">Bank</span><br />{p.bankHint ? `${p.bankHint} · PAN ${p.panHint}` : "Not added yet"}</div>
            </div>
          </div>

          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
            <Stat icon="fa-hourglass-half" label="On hold" value={money2(data.balance.hold)} />
            <Stat icon="fa-circle-check" label="Ready" value={money2(data.balance.ready)} />
            <Stat icon="fa-paper-plane" label="In payout" value={money2(data.balance.requested)} />
            <Stat icon="fa-indian-rupee-sign" label="Paid" value={money2(data.balance.paid)} />
          </div>

          {p.status === "approved" || p.status === "suspended" ? (
            <div className="row small">
              <span className="muted">Commission rate:</span><b>{p.commissionPercent ? `${p.commissionPercent}% (special)` : "programme rate"}</b>
              <button className="btn btn-sm" onClick={() => setRate(p.commissionPercent ? String(p.commissionPercent) : "")}>Change</button>
            </div>
          ) : null}

          <section>
            <h3 style={{ marginBottom: 8 }}>Customers they brought ({data.referrals.length})</h3>
            <p className="small muted" style={{ marginBottom: 8 }}>Real emails are shown here so you can spot fake or self-made sign-ups.</p>
            {data.referrals.length === 0 ? <Empty icon="fa-user-plus" text="No sign-ups yet." /> : (
              <div className="table-wrap"><table className="stack"><thead><tr><th>Customer</th><th>Mobile</th><th>Signed up</th><th>Commission</th></tr></thead>
                <tbody>{data.referrals.map((r) => <tr key={r.id}><td><b>{r.name}</b><span className="sub">{r.email}</span></td><td data-label="Mobile">{r.phone || "—"}</td><td data-label="Signed up">{date(r.joined)}</td><td data-label="Commission">{r.commission ? <span className={`badge ${CTONE[r.commission]?.[1] || ""}`}>{CTONE[r.commission]?.[0]}</span> : <span className="muted">none yet</span>}</td></tr>)}</tbody></table></div>
            )}
          </section>

          <section>
            <h3 style={{ marginBottom: 8 }}>Commissions ({data.commissions.length})</h3>
            {data.commissions.length === 0 ? <Empty icon="fa-coins" text="No commission yet." /> : (
              <div className="table-wrap"><table className="stack"><thead><tr><th>Date</th><th>Customer paid</th><th>Commission</th><th>Status</th><th /></tr></thead>
                <tbody>{data.commissions.map((c) => {
                  const [l, t] = CTONE[c.status] || [c.status, ""];
                  return (
                    <tr key={c.id}>
                      <td>{date(c.date)}<span className="sub">{c.plan} · {c.cycle}</span></td>
                      <td data-label="Customer paid">{money2(c.paid)}</td>
                      <td data-label="Commission"><b>{money2(c.amount)}</b><span className="sub">{c.percent}%</span></td>
                      <td data-label="Status"><span className={`badge ${t}`}>{l}</span><span className="sub">{c.status === "pending" ? `withdrawable ${date(c.availableOn)}` : c.reversedReason || ""}</span></td>
                      <td>{c.status === "pending" && <button className="btn btn-sm btn-danger" onClick={() => setAsk({ title: "Reverse this commission", text: `Takes back ${money2(c.amount)} from this partner (for example a refund or a fake sign-up). The partner can see it as cancelled.`, label: "Reason", button: "Reverse", danger: true, run: (v) => api.put(`/partner-commissions/${c.id}/reverse`, { reason: v }) })}>Reverse</button>}</td>
                    </tr>);
                })}</tbody></table></div>
            )}
          </section>

          {data.payouts.length > 0 && <section>
            <h3 style={{ marginBottom: 8 }}>Payouts</h3>
            <div className="table-wrap"><table className="stack"><thead><tr><th>Requested</th><th>Amount</th><th>Sent</th><th>Status</th></tr></thead>
              <tbody>{data.payouts.map((x) => <tr key={x.id}><td>{dateTime(x.date)}</td><td data-label="Amount">{money2(x.amount)}{x.tds > 0 && <span className="sub">TDS {money2(x.tds)}</span>}</td><td data-label="Sent"><b>{money2(x.net)}</b></td><td data-label="Status">{x.status}{x.utr && <span className="sub">UTR {x.utr}</span>}{x.rejectedReason && <span className="sub">{x.rejectedReason}</span>}</td></tr>)}</tbody></table></div>
          </section>}
        </div>
      )}
      <Ask ask={ask} busy={busy} onClose={() => setAsk(null)} onSubmit={(v) => act(() => ask.run(v), "Done")} />
      <Modal open={rate !== null} onClose={() => setRate(null)} title="Commission rate" width={420}
        footer={<><button className="btn" onClick={() => setRate(null)}>Cancel</button><button className="btn btn-primary" disabled={busy} onClick={() => act(async () => { const r = await api.put(`/partners/${id}/rate`, { percent: rate === "" ? null : Number(rate) }); setRate(null); return r; }, "Saved")}>Save</button></>}>
        <p className="small muted" style={{ marginBottom: 10 }}>A special rate for this partner only. It applies to payments from now on. Leave empty to use the programme rate.</p>
        <div className="field"><label htmlFor="rate">Percent (1 to 50)</label><input id="rate" className="input" type="number" min="1" max="50" step="0.5" value={rate ?? ""} onChange={(e) => setRate(e.target.value)} placeholder="Programme rate" /></div>
      </Modal>
    </Modal>
  );
};

// ───────────────────────── partner lists ─────────────────────────
const PartnerList = ({ pendingOnly, onChanged }) => {
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const [ask, setAsk] = useState(null);
  const [busy, setBusy] = useState(false);
  const dq = useDebounced(q);
  const st = pendingOnly ? "pending" : status;
  useEffect(() => setPage(1), [st, dq]);
  const { data, loading, error, reload } = useLoad(() => api.get("/partners", { params: { status: st, q: dq, page } }).then((r) => r.data), [st, dq, page]);

  const act = async (fn) => {
    setBusy(true);
    try { const r = await fn(); toast(r?.data?.message || "Done"); setAsk(null); reload(); onChanged(); }
    catch (err) { toast(errorText(err), "err"); } finally { setBusy(false); }
  };

  return (
    <div className="card">
      {!pendingOnly && (
        <div className="filters" style={{ marginBottom: 14 }}>
          <input className="input" placeholder="Search name, email, code or mobile" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search partners" />
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="">All statuses</option><option value="approved">Approved</option><option value="pending">Waiting</option><option value="suspended">Paused</option><option value="rejected">Rejected</option></select>
        </div>
      )}
      {error ? <ErrorNote text={error} onRetry={reload} /> : loading && !data ? <Skeleton n={4} h={52} /> : !data?.partners.length ? <Empty icon="fa-handshake" text={pendingOnly ? "No applications waiting. You are all caught up." : "No partners found."} /> : (
        <div className="table-wrap"><table className="stack">
          <thead><tr><th>Partner</th>{pendingOnly ? <th>How they will promote</th> : <><th>Status</th><th>Customers</th><th>Ready</th><th>On hold</th><th>Paid</th></>}<th /></tr></thead>
          <tbody>{data.partners.map((p) => (
            <tr key={p.id}>
              <td><button className="btn btn-sm" style={{ border: 0, background: "none", padding: 0, textAlign: "left", fontWeight: 700 }} onClick={() => setOpen(p.id)}>{p.name}</button><span className="sub">{p.email} · {p.phone}</span><span className="sub">Applied {date(p.createdAt)}</span></td>
              {pendingOnly ? <td data-label="Promotes via" style={{ maxWidth: 360 }}>{p.channel}{p.link && <span className="sub"><a href={p.link} target="_blank" rel="noopener noreferrer">{p.link}</a></span>}</td> : <>
                <td data-label="Status"><Status s={p.status} />{p.code && <span className="sub">{p.code}</span>}</td>
                <td data-label="Customers">{p.customers}<span className="sub">{p.signups} sign-ups · {p.clicks} visits</span></td>
                <td data-label="Ready">{money2(p.ready)}</td><td data-label="On hold">{money2(p.hold)}</td><td data-label="Paid">{money2(p.paid)}</td></>}
              <td><div className="row">
                {pendingOnly && <>
                  <button className="btn btn-sm btn-primary" disabled={busy} onClick={() => act(() => api.put(`/partners/${p.id}/approve`))}>Approve</button>
                  <button className="btn btn-sm btn-danger" onClick={() => setAsk({ title: `Reject ${p.name}`, text: "The partner will see this reason and get an email.", label: "Reason", button: "Reject", danger: true, run: (v) => api.put(`/partners/${p.id}/reject`, { reason: v }) })}>Reject</button>
                </>}
                <button className="btn btn-sm" onClick={() => setOpen(p.id)}>Open</button>
              </div></td>
            </tr>))}</tbody></table></div>
      )}
      {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="partners" />}
      {open && <PartnerDrawer id={open} onClose={() => setOpen(null)} onChanged={() => { reload(); onChanged(); }} />}
      <Ask ask={ask} busy={busy} onClose={() => setAsk(null)} onSubmit={(v) => act(() => ask.run(v))} />
    </div>
  );
};

// ───────────────────────── payouts ─────────────────────────
const Payouts = ({ onChanged }) => {
  const toast = useToast();
  const [status, setStatus] = useState("requested");
  const { data, loading, error, reload } = useLoad(() => api.get("/partner-payouts", { params: { status } }).then((r) => r.data.payouts), [status]);
  const [ask, setAsk] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (v) => {
    setBusy(true);
    try { const r = await ask.run(v); toast(r?.data?.message || "Done"); setAsk(null); reload(); onChanged(); }
    catch (err) { toast(errorText(err), "err"); } finally { setBusy(false); }
  };
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); toast("Copied"); } catch { toast("Copy failed", "err"); } };

  return (
    <div className="card">
      <div className="tabs" style={{ marginBottom: 14 }}>{[["requested", "To pay"], ["paid", "Paid"], ["rejected", "Rejected"]].map(([k, l]) => <button key={k} className={`tab ${status === k ? "on" : ""}`} onClick={() => setStatus(k)}>{l}</button>)}</div>
      {error ? <ErrorNote text={error} onRetry={reload} /> : loading && !data ? <Skeleton n={3} h={110} /> : !data?.length ? <Empty icon="fa-money-bill-transfer" text={status === "requested" ? "No payouts waiting." : "Nothing here yet."} /> : (
        <div className="grid" style={{ gap: 12 }}>
          {data.map((x) => (
            <div key={x.id} className="card" style={{ boxShadow: "none" }}>
              <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                <div><b>{x.partner?.name || "Partner"}</b> <span className="muted small">{x.partner?.email} · {x.partner?.code}</span><div className="small muted">Requested {dateTime(x.date)} · {x.count} commission{x.count === 1 ? "" : "s"}</div></div>
                <div style={{ textAlign: "right" }}><b style={{ fontSize: 22 }}>{money2(x.net)}</b><div className="small muted">to send{x.tds > 0 ? ` · gross ${money2(x.amount)}, TDS ${x.tdsPercent}% = ${money2(x.tds)}` : ""}</div></div>
              </div>
              {x.status === "requested" && (
                <>
                  {x.bank ? (
                    <div className="form-grid small" style={{ margin: "12px 0", padding: 12, background: "var(--tint)", borderRadius: 12 }}>
                      <div><span className="muted">Name on account</span><br /><b>{x.bank.holder}</b></div>
                      <div><span className="muted">PAN</span><br /><b>{x.bank.pan}</b></div>
                      {x.bank.account && <div><span className="muted">Account number</span><br /><b>{x.bank.account}</b> <button className="btn btn-sm" onClick={() => copy(x.bank.account)}>Copy</button></div>}
                      {x.bank.ifsc && <div><span className="muted">IFSC</span><br /><b>{x.bank.ifsc}</b> <button className="btn btn-sm" onClick={() => copy(x.bank.ifsc)}>Copy</button></div>}
                      {x.bank.upi && <div><span className="muted">UPI</span><br /><b>{x.bank.upi}</b> <button className="btn btn-sm" onClick={() => copy(x.bank.upi)}>Copy</button></div>}
                    </div>
                  ) : <p className="alert err" style={{ margin: "12px 0" }}>The bank details could not be read. Ask the partner to save them again, then reject this request.</p>}
                  {x.partner?.status !== "approved" && <p className="small" style={{ margin: "8px 0", color: "var(--danger, #485EB0)" }}><b>This partner is {x.partner?.status}.</b> Check before paying.</p>}
                  <div className="row">
                    <button className="btn btn-primary btn-sm" onClick={() => setAsk({ title: `Mark ${money2(x.net)} as paid`, text: "Send the money from your bank first, then enter the bank's transaction reference (UTR). The partner is emailed.", label: "UTR / transaction reference", min: 6, max: 40, button: "Mark as paid", run: (v) => api.put(`/partner-payouts/${x.id}/paid`, { utr: v }) })}>Mark as paid</button>
                    <button className="btn btn-danger btn-sm" onClick={() => setAsk({ title: "Reject this payout", text: "The money goes back to the partner's balance and they see your reason.", label: "Reason", button: "Reject payout", danger: true, run: (v) => api.put(`/partner-payouts/${x.id}/reject`, { reason: v }) })}>Reject</button>
                  </div>
                </>
              )}
              {x.status === "paid" && <p className="small muted" style={{ marginTop: 8 }}>Paid {dateTime(x.paidAt)} · UTR {x.utr} · {x.bankHint}</p>}
              {x.status === "rejected" && <p className="small muted" style={{ marginTop: 8 }}>Rejected: {x.rejectedReason}</p>}
            </div>
          ))}
        </div>
      )}
      <Ask ask={ask} busy={busy} onClose={() => setAsk(null)} onSubmit={submit} />
    </div>
  );
};

// ───────────────────────── rules ─────────────────────────
const Rules = () => {
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(() => api.get("/partner-settings").then((r) => r.data.program), []);
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF({ ...data }); }, [data]);
  if (error) return <ErrorNote text={error} onRetry={reload} />;
  if (loading || !f) return <Skeleton n={3} h={60} />;
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = async () => {
    setBusy(true);
    try { const r = await api.put("/partner-settings", f); toast(r.data.message); reload(); }
    catch (err) { toast(errorText(err), "err"); } finally { setBusy(false); }
  };
  return (
    <div className="card" style={{ maxWidth: 720 }}>
      <label className="check" style={{ marginBottom: 14 }}><input type="checkbox" checked={f.enabled} onChange={(e) => set("enabled", e.target.checked)} /> Partner programme is on</label>
      <p className="small muted" style={{ marginBottom: 14 }}>When it is off, new partners cannot apply, new sign-ups are not attached to any partner and no new commission is created. Existing balances stay safe.</p>
      <div className="form-grid">
        <div className="field"><label htmlFor="pr-pct">Commission (% of the first plan payment)</label><input id="pr-pct" className="input" type="number" min="1" max="50" step="0.5" value={f.commissionPercent} onChange={(e) => set("commissionPercent", e.target.value)} /></div>
        <div className="field"><label htmlFor="pr-hold">Hold period (days)</label><input id="pr-hold" className="input" type="number" min="0" max="60" value={f.holdDays} onChange={(e) => set("holdDays", e.target.value)} /></div>
        <div className="field"><label htmlFor="pr-min">Minimum payout (₹)</label><input id="pr-min" className="input" type="number" min="100" step="50" value={f.minPayout} onChange={(e) => set("minPayout", e.target.value)} /></div>
        <div className="field"><label htmlFor="pr-tds">Tax held back, TDS (%)</label><input id="pr-tds" className="input" type="number" min="0" max="30" step="0.5" value={f.tdsPercent} onChange={(e) => set("tdsPercent", e.target.value)} /></div>
      </div>
      <p className="small muted" style={{ margin: "12px 0" }}>Changes apply to payments and payout requests from now on. Commission already earned keeps the rate it was earned at. Please confirm the TDS rate with your accountant before your first payout (commission is usually under Section 194H).</p>
      <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save rules"}</button>
    </div>
  );
};

// ───────────────────────── page ─────────────────────────
const Partners = () => {
  const [tab, setTab] = useState("applications");
  const { data: s, reload } = useLoad(() => api.get("/partners/summary").then((r) => r.data), []);

  return (
    <>
      <div className="page-head"><div><h1>Partners</h1><p>People who share Bookwisely and earn commission. Nobody earns until you approve them. Payouts are sent by you, from your bank.</p></div></div>

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", marginBottom: 16 }}>
        <div className="card"><Stat icon="fa-user-clock" label="Applications waiting" value={s ? s.partners.pending : "…"} /></div>
        <div className="card"><Stat icon="fa-handshake" label="Active partners" value={s ? s.partners.approved : "…"} sub={s && s.partners.suspended ? `${s.partners.suspended} paused` : undefined} /></div>
        <div className="card"><Stat icon="fa-money-bill-transfer" label="Payouts to send" value={s ? s.payoutsWaiting : "…"} sub={s ? money2(s.payoutsWaitingAmount) : undefined} /></div>
        <div className="card"><Stat icon="fa-scale-balanced" label="Owed to partners" value={s ? money2(s.owed) : "…"} sub={s ? `${money2(s.paidOut)} paid so far` : undefined} /></div>
      </div>

      <div className="tabs" style={{ marginBottom: 16 }}>
        {TABS.map(([k, l]) => (
          <button key={k} className={`tab ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>
            {l}{k === "applications" && s?.partners.pending ? ` (${s.partners.pending})` : ""}{k === "payouts" && s?.payoutsWaiting ? ` (${s.payoutsWaiting})` : ""}
          </button>
        ))}
      </div>

      {tab === "applications" && <PartnerList pendingOnly onChanged={reload} />}
      {tab === "partners" && <PartnerList onChanged={reload} />}
      {tab === "payouts" && <Payouts onChanged={reload} />}
      {tab === "settings" && <Rules />}
    </>
  );
};

export default Partners;

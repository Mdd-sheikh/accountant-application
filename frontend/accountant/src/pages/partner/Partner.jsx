import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Context } from "../../context/Context";
import { assests } from "../../assets/assests";
import { formatINR } from "../../utils/format";
import usePageMeta from "../../landing-page/shared/usePageMeta";
import "./Partner.css";

const TOKEN_KEY = "bw-partner-token";
const getTok = () => { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; } };
const setTok = (t) => { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch { /* private mode */ } };

const day = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
const errText = (e, fallback = "Something went wrong. Please try again.") =>
  e?.response?.data?.message || (e?.code === "ERR_NETWORK" ? "Can't reach the server. Check your connection." : fallback);

/** The rules, in plain words. The numbers come from the server, so this always matches what really happens. */
const Terms = ({ p }) => (
  <ol className="pt-terms">
    <li>Share Bookwisely honestly. No false promises, no spam messages and no look-alike websites or misleading ads.</li>
    <li>You earn <b>{p.commissionPercent}%</b> of what a customer pays for their <b>first</b> paid plan, when they sign up through your link after you are approved.</li>
    <li>Each commission is held for <b>{p.holdDays} days</b> in case of a refund. After that it is yours to withdraw once you have <b>₹{p.minPayout}</b> ready.</li>
    <li>You cannot earn from your own account or accounts you control. That commission is cancelled and your partner account can be removed.</li>
    <li>If a customer's payment is refunded, the commission for it is cancelled.</li>
    <li>A valid PAN is needed. Tax (TDS) is deducted from payouts where the law requires it.</li>
    <li>Bookwisely may refuse, pause or end any partner account to protect customers and the programme.</li>
  </ol>
);

const Header = ({ right }) => (
  <header className="pt-head">
    <Link to="/" className="pt-brand" aria-label="Bookwisely home"><img src={assests.logo} width="36" height="36" alt="" /><b>Bookwisely</b><span>Partners</span></Link>
    <div className="pt-head-r">{right}</div>
  </header>
);

// ───────────────────────── signed out: what it is, apply, sign in ─────────────────────────
const Welcome = ({ api, program, onAuthed }) => {
  const resetToken = useMemo(() => new URLSearchParams(window.location.search).get("reset") || "", []);
  const [mode, setMode] = useState(resetToken ? "reset" : "apply");     // apply | login | forgot | reset
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", channel: "", link: "", terms: false });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const p = program || { commissionPercent: 20, holdDays: 7, minPayout: 500 };
  const closed = program?.enabled === false;               // the admin switched the programme off: no new applications

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "apply") {
        const { data } = await api.post("/register", f);
        toast.success(data.message); onAuthed(data.token);
      } else if (mode === "login") {
        const { data } = await api.post("/login", { email: f.email, password: f.password });
        onAuthed(data.token);
      } else if (mode === "forgot") {
        const { data } = await api.post("/forgot", { email: f.email, baseUrl: window.location.origin });
        toast.success(data.message); setMode("login");
      } else {
        const { data } = await api.post("/reset", { token: resetToken, newPassword: f.password });
        toast.success(data.message); window.history.replaceState({}, "", "/partner"); set("password", ""); setMode("login");
      }
    } catch (err) { toast.error(errText(err)); } finally { setBusy(false); }
  };

  const title = { apply: "Apply to become a partner", login: "Sign in to your partner account", forgot: "Reset your password", reset: "Choose a new password" }[mode];

  return (
    <>
      <Header right={<Link className="pt-link" to="/">Back to website</Link>} />
      <main className="pt-wrap">
        <section className="pt-hero">
          <span className="pt-eyebrow">Partner programme</span>
          <h1>Earn {p.commissionPercent}% every time someone you bring becomes a paying customer</h1>
          <p>Accountants, CAs, creators and business advisers share Bookwisely with the people they already help. You get a personal link and a dashboard that shows every sign-up and every rupee earned.</p>
          <ul className="pt-points">
            <li><b>{p.commissionPercent}%</b><span>of the customer's first plan payment</span></li>
            <li><b>₹{p.minPayout}</b><span>minimum to withdraw to your bank</span></li>
            <li><b>{p.holdDays} days</b><span>until a commission can be withdrawn</span></li>
          </ul>
          <ol className="pt-steps">
            <li><i>1</i><div><b>Apply</b><span>Tell us how you will share. We review every application.</span></div></li>
            <li><i>2</i><div><b>Get approved</b><span>You receive your own referral link and code.</span></div></li>
            <li><i>3</i><div><b>Share your link</b><span>People who sign up through it are tracked to you.</span></div></li>
            <li><i>4</i><div><b>Get paid</b><span>Withdraw your earnings to your bank account.</span></div></li>
          </ol>
        </section>

        <section className="pt-card pt-auth" aria-label={title}>
          <h2>{title}</h2>
          {(mode === "apply" || mode === "login") && (
            <div className="pt-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={mode === "apply"} className={mode === "apply" ? "on" : ""} onClick={() => setMode("apply")}>Apply</button>
              <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "on" : ""} onClick={() => setMode("login")}>Sign in</button>
            </div>
          )}
          {closed && mode === "apply" && <p className="pt-fine" role="status"><b>We are not taking new partners right now.</b> Please check back soon. Existing partners can still sign in.</p>}
          <form onSubmit={submit} className="pt-form">
            {mode === "apply" && <>
              <label>Full name<input value={f.name} onChange={(e) => set("name", e.target.value)} required maxLength={80} autoComplete="name" /></label>
              <label>Mobile number<input value={f.phone} onChange={(e) => set("phone", e.target.value)} required inputMode="numeric" maxLength={14} autoComplete="tel" placeholder="10 digit number" /></label>
            </>}
            {mode !== "reset" && <label>Email<input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} required autoComplete="email" /></label>}
            {mode !== "forgot" && <label>{mode === "reset" ? "New password" : "Password"}<input type="password" value={f.password} onChange={(e) => set("password", e.target.value)} required minLength={mode === "login" ? 1 : 10} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder={mode === "login" ? "" : "At least 10 characters"} /></label>}
            {mode === "apply" && <>
              <label>How will you share Bookwisely?<textarea value={f.channel} onChange={(e) => set("channel", e.target.value)} required rows={3} maxLength={400} placeholder="For example: I am a CA with 80 small-business clients, or I run a YouTube channel on GST." /></label>
              <label>Your website or social page <small>(optional)</small><input type="url" value={f.link} onChange={(e) => set("link", e.target.value)} placeholder="https://" maxLength={200} /></label>
              <details className="pt-details"><summary>Partner terms</summary><Terms p={p} /></details>
              <label className="pt-check"><input type="checkbox" checked={f.terms} onChange={(e) => set("terms", e.target.checked)} /> <span>I have read and accept the partner terms.</span></label>
            </>}
            <button className="pt-btn" type="submit" disabled={busy || (mode === "apply" && (!f.terms || closed))}>
              {busy ? "Please wait…" : { apply: "Submit application", login: "Sign in", forgot: "Email me a reset link", reset: "Save new password" }[mode]}
            </button>
            {mode === "login" && <button type="button" className="pt-link pt-forgot" onClick={() => setMode("forgot")}>Forgot your password?</button>}
            {(mode === "forgot" || mode === "reset") && <button type="button" className="pt-link pt-forgot" onClick={() => setMode("login")}>Back to sign in</button>}
          </form>
          {mode === "apply" && <p className="pt-fine">Applying is free. You cannot earn until your application is approved.</p>}
        </section>
      </main>
    </>
  );
};

// ───────────────────────── signed in ─────────────────────────
const STATUS = { signed_up: "Signed up", paid: "Paid a plan", refunded: "Refunded" };
const COMM = { pending: "On hold / ready", in_payout: "In your payout", paid: "Paid to you", reversed: "Cancelled" };

const BankForm = ({ api, partner, onSaved, onCancel }) => {
  const [b, setB] = useState({ holder: partner.name || "", account: "", ifsc: "", upi: "", pan: "", password: "" });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setB((x) => ({ ...x, [k]: v }));
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const { data } = await api.put("/bank", b); toast.success(data.message); onSaved(); }
    catch (err) { toast.error(errText(err)); } finally { setBusy(false); }
  };
  return (
    <form className="pt-form pt-bank" onSubmit={save}>
      <label>Name on the bank account<input value={b.holder} onChange={(e) => set("holder", e.target.value)} required maxLength={80} /></label>
      <div className="pt-two">
        <label>Account number<input value={b.account} onChange={(e) => set("account", e.target.value.replace(/\D/g, ""))} inputMode="numeric" maxLength={18} autoComplete="off" /></label>
        <label>IFSC code<input value={b.ifsc} onChange={(e) => set("ifsc", e.target.value.toUpperCase())} maxLength={11} autoComplete="off" placeholder="HDFC0001234" /></label>
      </div>
      <label>or UPI id <small>(optional)</small><input value={b.upi} onChange={(e) => set("upi", e.target.value)} maxLength={64} autoComplete="off" placeholder="name@bank" /></label>
      <label>PAN <small>(needed for tax on commission)</small><input value={b.pan} onChange={(e) => set("pan", e.target.value.toUpperCase())} required maxLength={10} autoComplete="off" placeholder="ABCDE1234F" /></label>
      <label>Your account password <small>(to confirm it is you)</small><input type="password" value={b.password} onChange={(e) => set("password", e.target.value)} required autoComplete="current-password" /></label>
      <div className="pt-row"><button className="pt-btn" disabled={busy}>{busy ? "Saving…" : "Save bank details"}</button><button type="button" className="pt-btn ghost" onClick={onCancel}>Cancel</button></div>
      <p className="pt-fine">Your details are stored encrypted and only the last digits are ever shown back. If you change existing details, payouts pause for 24 hours to protect your money.</p>
    </form>
  );
};

const Dashboard = ({ api, onSignOut }) => {
  const [d, setD] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("customers");
  const [bankOpen, setBankOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { const { data } = await api.get("/dashboard"); setD(data); setError(""); }
    catch (e) {
      if (e?.response?.data?.code === "PARTNER_AUTH") { onSignOut(); return; }
      setError(errText(e, "Could not load your dashboard."));
    }
  }, [api, onSignOut]);
  useEffect(() => { load(); }, [load]);

  if (error && !d) return <><Header right={<button className="pt-link" onClick={onSignOut}>Sign out</button>} /><main className="pt-wrap one"><div className="pt-card"><p>{error}</p><button className="pt-btn" onClick={load}>Try again</button></div></main></>;
  if (!d) return <><Header /><main className="pt-wrap one"><div className="pt-card pt-skel" /></main></>;

  const { partner: p, program, stats, balance: bal } = d;
  const link = p.code ? `${window.location.origin}/?ref=${p.code}` : "";
  const message = `I use Bookwisely for GST billing and accounting. Try it with my link: ${link}`;
  const copy = async () => { try { await navigator.clipboard.writeText(link); toast.success("Link copied"); } catch { toast.error("Copy failed. Select the link and copy it."); } };

  const withdraw = async () => {
    setBusy(true);
    try { const { data } = await api.post("/payout"); toast.success(data.message); await load(); }
    catch (e) { toast.error(errText(e)); } finally { setBusy(false); }
  };

  let hint = "";
  if (p.status === "approved") {
    if (bal.hasOpenRequest) hint = "Your payout request is waiting to be paid.";
    else if (!bal.hasBank) hint = "Add your bank details to withdraw.";
    else if (bal.bankWaitUntil) hint = `You changed your bank details, so payouts open again on ${day(bal.bankWaitUntil)}.`;
    else if (bal.ready < program.minPayout) hint = `You can withdraw once ₹${program.minPayout} is ready. ₹${(program.minPayout - bal.ready).toFixed(2).replace(/\.00$/, "")} to go.`;
  }

  return (
    <>
      <Header right={<><span className="pt-who">{p.name}</span><button className="pt-link" onClick={onSignOut}>Sign out</button></>} />
      <main className="pt-wrap one">
        <div className="pt-title"><h1>Partner dashboard</h1><span className={`pt-badge ${p.status}`}>{p.status === "approved" ? "Approved" : p.status === "pending" ? "Waiting for approval" : p.status === "rejected" ? "Not approved" : "Paused"}</span></div>

        {p.status === "pending" && <div className="pt-card pt-note"><h2>Your application is being reviewed</h2><p>We check every application by hand. You will get an email at <b>{p.email}</b> as soon as it is decided. Until then you have no referral link and cannot earn.</p></div>}
        {p.status === "rejected" && <div className="pt-card pt-note"><h2>We could not approve your application</h2><p>{p.rejectionReason || "No reason was given."}</p><p className="pt-fine">If you think this is a mistake, write to support@bookwisely.in.</p></div>}
        {p.status === "suspended" && <div className="pt-card pt-note"><h2>Your partner account is paused</h2><p>{p.suspendedReason || "No reason was given."} New sign-ups do not earn commission and payouts are on hold.</p><p className="pt-fine">Write to support@bookwisely.in if you think this is a mistake.</p></div>}

        {p.status === "approved" && <>
          <section className="pt-card pt-linkcard">
            <div><span className="pt-label">Your referral link</span><div className="pt-link-box"><code>{link}</code></div><span className="pt-fine">Your code: <b>{p.code}</b> · You earn <b>{program.commissionPercent}%</b> of each customer's first plan payment</span></div>
            <div className="pt-row"><button className="pt-btn" onClick={copy}>Copy link</button><a className="pt-btn ghost" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(message)}`}>Share on WhatsApp</a></div>
          </section>

          <section className="pt-kpis">
            <div className="pt-card"><span>Link visits</span><b>{stats.clicks}</b></div>
            <div className="pt-card"><span>Sign-ups</span><b>{stats.signups}</b></div>
            <div className="pt-card"><span>Paying customers</span><b>{stats.customers}</b></div>
            <div className="pt-card"><span>Total earned</span><b>{formatINR(stats.earned)}</b></div>
          </section>

          <section className="pt-grid">
            <div className="pt-card pt-money">
              <span className="pt-label">Ready to withdraw</span>
              <b className="pt-big">{formatINR(bal.ready)}</b>
              <button className="pt-btn" onClick={withdraw} disabled={!bal.canRequest || busy}>{busy ? "Sending…" : `Withdraw ${formatINR(bal.ready)}`}</button>
              {hint && <p className="pt-fine">{hint}</p>}
              <dl>
                <div><dt>On hold ({program.holdDays} days)</dt><dd>{formatINR(bal.hold)}</dd></div>
                <div><dt>In a payout request</dt><dd>{formatINR(bal.requested)}</dd></div>
                <div><dt>Paid to you</dt><dd>{formatINR(bal.paid)}</dd></div>
              </dl>
              {program.tdsPercent > 0 && <p className="pt-fine">Tax (TDS {program.tdsPercent}%) is deducted from each payout.</p>}
            </div>

            <div className="pt-card">
              <span className="pt-label">Where we send your money</span>
              {!bankOpen && <>
                {p.bankHint ? <p className="pt-bankline"><b>{p.bankHint}</b><br /><span className="pt-fine">PAN {p.panHint}</span></p> : <p className="pt-fine">No bank details yet.</p>}
                <button className="pt-btn ghost" onClick={() => setBankOpen(true)}>{p.bankHint ? "Change bank details" : "Add bank details"}</button>
              </>}
              {bankOpen && <BankForm api={api} partner={p} onCancel={() => setBankOpen(false)} onSaved={() => { setBankOpen(false); load(); }} />}
            </div>
          </section>

          <section className="pt-card">
            <div className="pt-tabs wide" role="tablist">
              {[["customers", `Your sign-ups (${d.referrals.length})`], ["earnings", `Earnings (${d.commissions.length})`], ["payouts", `Payouts (${d.payouts.length})`]].map(([k, l]) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>
              ))}
            </div>

            {tab === "customers" && (d.referrals.length === 0 ? <p className="pt-empty">No sign-ups yet. Share your link and they will appear here. For privacy, names are partly hidden.</p> :
              <div className="pt-table"><table><thead><tr><th>Customer</th><th>Signed up</th><th>Status</th></tr></thead><tbody>
                {d.referrals.map((r, i) => <tr key={i}><td data-label="Customer">{r.name}</td><td data-label="Signed up">{day(r.joined)}</td><td data-label="Status"><span className={`pt-badge ${r.status}`}>{STATUS[r.status]}</span></td></tr>)}
              </tbody></table></div>)}

            {tab === "earnings" && (d.commissions.length === 0 ? <p className="pt-empty">You earn when a customer you brought pays for their first plan.</p> :
              <div className="pt-table"><table><thead><tr><th>Customer</th><th>Plan</th><th>They paid</th><th>You earn</th><th>Status</th></tr></thead><tbody>
                {d.commissions.map((c) => {
                  const ready = c.status === "pending" && new Date(c.availableOn) <= new Date();
                  return <tr key={c.id}><td data-label="Customer">{c.customer}<small>{day(c.date)}</small></td><td data-label="Plan">{c.plan} · {c.cycle}</td><td data-label="They paid">{formatINR(c.paid)}</td><td data-label="You earn"><b>{formatINR(c.amount)}</b><small>{c.percent}%</small></td>
                    <td data-label="Status"><span className={`pt-badge ${c.status}`}>{c.status === "pending" ? (ready ? "Ready to withdraw" : `On hold until ${day(c.availableOn)}`) : COMM[c.status]}</span></td></tr>;
                })}
              </tbody></table></div>)}

            {tab === "payouts" && (d.payouts.length === 0 ? <p className="pt-empty">Your payout requests will appear here.</p> :
              <div className="pt-table"><table><thead><tr><th>Date</th><th>Amount</th><th>You receive</th><th>Status</th></tr></thead><tbody>
                {d.payouts.map((x) => <tr key={x.id}><td data-label="Date">{day(x.date)}</td><td data-label="Amount">{formatINR(x.amount)}{x.tds > 0 && <small>TDS {formatINR(x.tds)}</small>}</td><td data-label="You receive"><b>{formatINR(x.net)}</b></td>
                  <td data-label="Status"><span className={`pt-badge ${x.status}`}>{x.status === "requested" ? "Waiting to be paid" : x.status === "paid" ? "Paid" : "Not paid"}</span>{x.utr && <small>Ref {x.utr}</small>}{x.rejectedReason && <small>{x.rejectedReason}</small>}</td></tr>)}
              </tbody></table></div>)}
          </section>

          <details className="pt-card pt-details"><summary>Partner terms</summary><Terms p={program} /></details>
        </>}
      </main>
    </>
  );
};

const Partner = () => {
  const { API_URL } = useContext(Context);
  usePageMeta({ title: "Partner programme | Bookwisely", description: "Earn commission by sharing Bookwisely, the GST billing and accounting software, with your clients and audience.", path: "/partner" });

  const [token, setToken] = useState(getTok());
  const [program, setProgram] = useState(null);
  const api = useMemo(() => {
    const i = axios.create({ baseURL: `${API_URL}/partner`, timeout: 30000 });
    i.interceptors.request.use((cfg) => { const t = getTok(); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg; });
    return i;
  }, [API_URL]);

  useEffect(() => { api.get("/program").then(({ data }) => setProgram(data.program)).catch(() => {}); }, [api]);

  const signIn = (t) => { setTok(t); setToken(t); window.scrollTo(0, 0); };
  const signOut = useCallback(() => { setTok(""); setToken(""); }, []);

  return <div className="pt">{token ? <Dashboard api={api} onSignOut={signOut} /> : <Welcome api={api} program={program} onAuthed={signIn} />}</div>;
};

export default Partner;

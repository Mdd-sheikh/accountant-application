import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import "./Insights.css";
import { Context } from "../../context/Context";
import StatusBadge from "../components/StatusBadge";
import { authHeaders, apiError, compactINR, formatDate, formatINR, formatINRWhole } from "../../utils/format";

import FeatureGate from "../components/FeatureGate";
const EXAMPLES = [
  "unpaid invoices from Sharma over ₹10,000",
  "overdue invoices",
  "paid last month above 5k",
  "biggest invoices this financial year",
  "due this week",
];

const LEVEL = {
  reliable: { label: "Reliable", tone: "green" },
  average: { label: "Average", tone: "amber" },
  risky: { label: "Risky", tone: "red" },
  new: { label: "Not enough history", tone: "grey" },
};

const shortDay = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/* ============================== smart search ============================== */
const SmartSearch = () => {
  const { API_URL } = useContext(Context);
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("ask") || "");
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef(null);

  const run = useCallback(async (text) => {
    const query = String(text ?? q).trim();
    if (query.length < 2) return;
    setBusy(true); setError("");
    try {
      const { data } = await axios.get(`${API_URL}/smart/search`, { ...authHeaders(), params: { q: query } });
      setRes(data);
    } catch (err) {
      setRes(null); setError(apiError(err, "Search failed. Please try again."));
    } finally { setBusy(false); }
  }, [API_URL, q]);

  // opened from Ctrl+K with ?ask=…
  const asked = params.get("ask");
  const lastAsked = useRef("");
  useEffect(() => {
    if (!asked || lastAsked.current === asked) return;
    lastAsked.current = asked;
    setQ(asked); run(asked);
    setParams({}, { replace: true });
  }, [asked]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e) => { e.preventDefault(); run(); };
  const pick = (text) => { setQ(text); run(text); input.current?.focus(); };

  return (
    <section className="ac-card in-search">
      <div className="ac-card-head"><h2><i className="fa-solid fa-wand-magic-sparkles" /> Ask about your invoices</h2></div>
      <form className="in-ask" onSubmit={submit} role="search">
        <i className="fa-solid fa-magnifying-glass" />
        <input ref={input} className="ac-input" value={q} onChange={(e) => setQ(e.target.value)} maxLength={200}
          placeholder="e.g. unpaid invoices from Sharma over ₹10,000" aria-label="Search your invoices in plain English" />
        <button className="ac-btn ac-btn-primary" disabled={busy || q.trim().length < 2}>{busy ? "Searching…" : "Search"}</button>
      </form>
      {!res && !error && (
        <div className="in-examples">
          <span>Try:</span>
          {EXAMPLES.map((x) => <button key={x} type="button" onClick={() => pick(x)}>{x}</button>)}
        </div>
      )}
      {error && <p className="in-error" role="alert"><i className="fa-solid fa-circle-exclamation" /> {error}</p>}

      {res && (
        <div className="in-results" aria-live="polite">
          <div className="in-chips">
            <span className="in-chips-label">Looking for</span>
            {res.chips.length ? res.chips.map((c) => <span className="in-chip" key={c}>{c}</span>) : <span className="in-chip">all invoices</span>}
          </div>
          <p className="in-summary">
            <b>{res.count}</b> invoice{res.count === 1 ? "" : "s"}
            {res.count > 0 && <> · {formatINRWhole(res.total)} total · <b>{formatINRWhole(res.balance)}</b> still to collect</>}
            {res.count > res.invoices.length && <> · showing the first {res.invoices.length}</>}
          </p>
          {res.invoices.length === 0 ? (
            <div className="ac-empty"><i className="fa-solid fa-file-circle-question" /><strong>No invoices match</strong><p>Try fewer words, or one of the examples above.</p></div>
          ) : (
            <div className="ac-table-wrap">
              <table className="ac-table stack">
                <thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Due</th><th className="num">Amount</th><th className="num">Balance</th><th>Status</th></tr></thead>
                <tbody>
                  {res.invoices.map((i) => (
                    <tr key={i._id}>
                      <td data-label="Invoice" className="strong"><Link to={`/503/invoice?q=${encodeURIComponent(i.invoiceNumber)}`}>{i.invoiceNumber}</Link></td>
                      <td data-label="Customer">{i.customer?.name}</td>
                      <td data-label="Date">{formatDate(i.date)}</td>
                      <td data-label="Due">{i.dueDate ? formatDate(i.dueDate) : "—"}</td>
                      <td data-label="Amount" className="num">{formatINR(i.totalAmount)}</td>
                      <td data-label="Balance" className="num strong">{formatINR(i.balance)}</td>
                      <td data-label="Status"><StatusBadge status={i.displayStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

/* ============================== cash-flow forecast ============================== */
const Forecast = ({ data }) => {
  const max = Math.max(1, ...data.weekly.map((w) => Math.max(w.scheduled, w.likely)));
  const empty = data.totalOutstanding === 0 && data.receivedThisMonth === 0;
  return (
    <section className="ac-card">
      <div className="ac-card-head"><h2><i className="fa-solid fa-chart-line" /> Cash-flow forecast</h2></div>
      <div className="in-kpis">
        <div><span>Received this month</span><b>{formatINRWhole(data.receivedThisMonth)}</b><small>from real payments</small></div>
        <div><span>Likely to arrive by month-end</span><b>{formatINRWhole(data.thisMonth.likelyMore)}</b><small>{formatINRWhole(data.thisMonth.scheduledMore)} on paper</small></div>
        <div><span>Likely in the next 30 days</span><b>{formatINRWhole(data.next30.likely)}</b><small>{formatINRWhole(data.next30.scheduled)} on paper · {data.next30.count} invoice{data.next30.count === 1 ? "" : "s"}</small></div>
        <div className={data.overdue.count ? "warn" : ""}><span>Overdue — worth chasing</span><b>{formatINRWhole(data.overdue.amount)}</b><small>{data.overdue.count} invoice{data.overdue.count === 1 ? "" : "s"}</small></div>
      </div>

      {empty ? (
        <div className="ac-empty"><i className="fa-solid fa-chart-column" /><strong>Nothing to forecast yet</strong><p>Once you have unpaid invoices, you'll see when the money is likely to arrive.</p></div>
      ) : (
        <>
          <div className="in-chart" role="img" aria-label={`Expected collections for the next ${data.weekly.length} weeks`}>
            {data.weekly.map((w, i) => (
              <div className="in-col" key={i} title={`${shortDay(w.from)}: likely ${formatINR(w.likely)} of ${formatINR(w.scheduled)} owed (${w.count} invoice${w.count === 1 ? "" : "s"})`}>
                <span className="in-amt">{w.likely ? compactINR(w.likely) : ""}</span>
                <div className="in-track">
                  <i className="in-paper" style={{ height: `${(w.scheduled / max) * 100}%` }} />
                  <i className="in-likely" style={{ height: `${(w.likely / max) * 100}%` }} />
                </div>
                <span className="in-wk">{shortDay(w.from)}</span>
              </div>
            ))}
          </div>
          <div className="in-legend"><span><i className="in-likely" /> Likely (adjusted for how each customer pays)</span><span><i className="in-paper" /> On paper</span><em>Weeks starting</em></div>

          {data.upcoming.length > 0 && (
            <div className="ac-table-wrap">
              <table className="ac-table stack">
                <thead><tr><th>Invoice</th><th>Customer</th><th>Due</th><th>Expected</th><th className="num">Balance</th><th className="num">Chance</th></tr></thead>
                <tbody>
                  {data.upcoming.map((u) => (
                    <tr key={u.invoiceId}>
                      <td data-label="Invoice" className="strong"><Link to={`/503/invoice?q=${encodeURIComponent(u.number)}`}>{u.number}</Link></td>
                      <td data-label="Customer">{u.customer}</td>
                      <td data-label="Due"><span>{formatDate(u.due)}{u.overdueDays > 0 && <span className="in-late"> · {u.overdueDays}d late</span>}</span></td>
                      <td data-label="Expected">{formatDate(u.expected)}</td>
                      <td data-label="Balance" className="num strong">{formatINR(u.balance)}</td>
                      <td data-label="Chance" className="num"><span className={`in-chance ${u.chance >= 0.8 ? "hi" : u.chance >= 0.55 ? "mid" : "lo"}`}>{Math.round(u.chance * 100)}%</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="in-note"><i className="fa-solid fa-circle-info" /> Expected date = due date + how late this customer usually pays. Chance comes from their payment score below. It is an estimate from your own history, not a promise.</p>
        </>
      )}
    </section>
  );
};

/* ============================== late-payer scores ============================== */
const Scores = ({ customers }) => {
  const [filter, setFilter] = useState("attention");
  const [all, setAll] = useState(false);
  const rows = useMemo(() => {
    let r = customers;
    if (filter === "attention") r = r.filter((c) => c.level === "risky" || c.level === "average" || c.overdueCount > 0);
    else if (filter === "risky") r = r.filter((c) => c.level === "risky");
    return r;
  }, [customers, filter]);
  const shown = all ? rows : rows.slice(0, 10);

  return (
    <section className="ac-card">
      <div className="ac-card-head">
        <h2><i className="fa-solid fa-user-clock" /> Customer payment scores</h2>
        <select className="ac-select in-filter" value={filter} onChange={(e) => { setFilter(e.target.value); setAll(false); }} aria-label="Filter customers">
          <option value="attention">Needs attention</option>
          <option value="risky">Risky only</option>
          <option value="all">Everyone</option>
        </select>
      </div>
      <p className="in-note top">Score out of 100 from how late each customer has paid before and what is overdue now. You'll also see a warning in the invoice editor before you bill a risky customer.</p>
      <div className="ac-table-wrap">
        <table className="ac-table stack">
          <thead><tr><th>Customer</th><th>Score</th><th>Usually pays</th><th className="num">Paid on time</th><th className="num">Outstanding</th><th className="num">Overdue</th></tr></thead>
          <tbody>
            {shown.length === 0 ? (
              <tr><td colSpan="6"><div className="ac-empty"><i className="fa-solid fa-face-smile" /><strong>{filter === "all" ? "No customer history yet" : "Nobody needs attention"}</strong><p>{filter === "all" ? "Scores appear once customers have invoices." : "Everyone with enough history pays reliably."}</p></div></td></tr>
            ) : shown.map((c) => (
              <tr key={c.key}>
                <td data-label="Customer" className="strong">{c.customerId ? <Link to={`/503/ledger/${c.customerId}`}>{c.name}</Link> : c.name}</td>
                <td data-label="Score">
                  <div className="in-score">
                    <span className={`ac-badge ac-badge-${LEVEL[c.level].tone}`}>{LEVEL[c.level].label}</span>
                    {c.level !== "new" && <><div className="in-bar"><i className={LEVEL[c.level].tone} style={{ width: `${c.score}%` }} /></div><b>{c.score}</b></>}
                  </div>
                </td>
                <td data-label="Usually pays">{c.paidCount ? (c.avgDelayDays > 1 ? `${Math.round(c.avgDelayDays)} days late` : c.avgDelayDays < -1 ? `${Math.abs(Math.round(c.avgDelayDays))} days early` : "on time") : "—"}</td>
                <td data-label="Paid on time" className="num">{c.onTimeRate == null ? "—" : `${c.onTimeRate}%`}</td>
                <td data-label="Outstanding" className="num">{c.outstanding ? formatINR(c.outstanding) : "—"}</td>
                <td data-label="Overdue" className="num strong">{c.overdueAmount ? <span className="in-late">{formatINR(c.overdueAmount)} · {c.maxOverdueDays}d</span> : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 10 && !all && <button className="ac-btn ac-btn-ghost in-more" onClick={() => setAll(true)}>Show all {rows.length}</button>}
    </section>
  );
};

/* ============================== data health ============================== */
const Health = () => {
  const { API_URL } = useContext(Context);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true); setError("");
    try { setRes((await axios.get(`${API_URL}/smart/health`, authHeaders())).data); }
    catch (err) { setError(apiError(err, "The check failed. Please try again.")); }
    finally { setBusy(false); }
  };

  return (
    <section className="ac-card">
      <div className="ac-card-head">
        <h2><i className="fa-solid fa-shield-halved" /> Invoice health check</h2>
        <button className="ac-btn ac-btn-ghost" onClick={run} disabled={busy}><i className={`fa-solid fa-rotate ${busy ? "fa-spin" : ""}`} /> {res ? "Run again" : "Run check"}</button>
      </div>
      <p className="in-note top">Looks through your latest invoices for repeated numbers, GSTIN typos, tax charged as CGST + SGST instead of IGST (or the reverse), and totals that don't add up.</p>
      {error && <p className="in-error" role="alert"><i className="fa-solid fa-circle-exclamation" /> {error}</p>}
      {res && (
        res.issues.length === 0 ? (
          <div className="in-ok"><i className="fa-solid fa-circle-check" /> No problems found in your latest {res.scanned} invoice{res.scanned === 1 ? "" : "s"}.</div>
        ) : (
          <>
            <p className="in-summary"><b>{res.errors}</b> to fix · <b>{res.warnings}</b> to review · checked {res.scanned} invoices</p>
            <ul className="in-issues">
              {res.issues.map((i, n) => (
                <li key={`${i.invoiceId}-${i.code}-${n}`} className={i.severity}>
                  <i className={`fa-solid ${i.severity === "error" ? "fa-circle-xmark" : "fa-triangle-exclamation"}`} />
                  <div>
                    <p>{i.message}</p>
                    <small><Link to={`/503/invoice?q=${encodeURIComponent(i.number)}`}>{i.number}</Link> · {i.customer || "—"} · {formatINR(i.amount)}</small>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )
      )}
    </section>
  );
};

/* ============================== page ============================== */
const Insights = () => (
  <FeatureGate feature="insights" icon="fa-wand-magic-sparkles"><InsightsPage /></FeatureGate>
);

const InsightsPage = () => {
  const { API_URL } = useContext(Context);
  const [forecast, setForecast] = useState(null);
  const [customers, setCustomers] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [f, r] = await Promise.all([
        axios.get(`${API_URL}/smart/forecast`, authHeaders()),
        axios.get(`${API_URL}/smart/risk`, authHeaders()),
      ]);
      setForecast(f.data); setCustomers(r.data.customers || []);
    } catch { setFailed(true); }
  }, [API_URL]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="in">
      <div className="ac-page-head">
        <div>
          <h1>Insights</h1>
          <p>Ask questions in plain English, see when money will arrive, and spot late payers — all worked out from your own invoices.</p>
        </div>
      </div>

      <SmartSearch />

      {failed ? (
        <section className="ac-card in-fail">
          <i className="fa-solid fa-plug-circle-xmark" />
          <h2>We couldn't load your insights</h2>
          <p>The server may be waking up, or it may need the latest update. Try again in a moment.</p>
          <button className="ac-btn ac-btn-primary" onClick={load}><i className="fa-solid fa-rotate" /> Try again</button>
        </section>
      ) : !forecast || !customers ? (
        <><div className="ac-skel" style={{ height: 320, marginBottom: 20 }} /><div className="ac-skel" style={{ height: 240 }} /></>
      ) : (
        <>
          <Forecast data={forecast} />
          <Scores customers={customers} />
        </>
      )}
      <Health />
    </div>
  );
};

export default Insights;

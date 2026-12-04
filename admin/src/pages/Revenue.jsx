import React, { useEffect, useState } from "react";
import api from "../api";
import { BarChart } from "../components/Charts";
import { Empty, ErrorNote, Pager, PlanBadge, Skeleton, Stat, useLoad } from "../components/ui";
import { date, dateTime, money, money2, moneyIn, num, shortDay, shortMonth } from "../format";

const compact = (n) => (n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : n >= 1000 ? `₹${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `₹${Math.round(n)}`);

const Revenue = () => {
  const rev = useLoad(() => api.get("/revenue").then((r) => r.data.revenue), []);
  const [plan, setPlan] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [plan, from, to]);
  const pays = useLoad(() => api.get("/payments", { params: { plan, from, to, page } }).then((r) => r.data), [plan, from, to, page]);

  if (rev.error) return <ErrorNote text={rev.error} onRetry={rev.reload} />;
  const r = rev.data;

  const exportCsv = () => {
    const rows = [["Date", "Customer", "Email", "Plan", "Billing", "Currency", "Amount", "Payment id"], ...(pays.data?.payments || []).map((p) => [new Date(p.paidAt).toISOString(), p.name || "", p.email || "", p.plan, p.cycle, p.currency || "INR", p.amount, p.paymentId || ""])];
    const csv = rows.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "bookwise-payments.csv"; a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <div className="page-head"><div><h1>Revenue</h1><p>Money actually received from subscriptions. Plans you give away free are not counted.</p></div></div>

      {rev.loading || !r ? <div className="grid g4"><Skeleton h={96} n={4} /></div> : (
        <>
          <div className="grid g4">
            <Stat icon="fa-sun" label="Today" value={money(r.today)} sub={`${r.counts.today} payments · yesterday ${money(r.yesterday)}`} />
            <Stat icon="fa-calendar-week" label="This week (from Mon)" value={money(r.week)} sub={`${r.counts.week} payments`} />
            <Stat icon="fa-calendar-days" label="This month" value={money(r.month)} sub={`${r.counts.month} payments · last month ${money(r.lastMonth)}`} />
            <Stat icon="fa-calendar" label={`This year (${r.labels.fy})`} value={money(r.fy)} sub={`${r.counts.fy} payments · from 1 April`} />
          </div>
          <div className="grid g3">
            <Stat icon="fa-arrow-trend-up" label="Monthly recurring (MRR)" value={money(r.mrr)} sub="what active subscriptions are worth each month" />
            <Stat icon="fa-chart-line" label="Annual run-rate" value={money(r.arr)} sub="MRR × 12" />
            <Stat icon="fa-vault" label="All time" value={money(r.allTime)} sub={`${num(r.allTimeCount)} payments · ${r.activeSubscribers} active subscribers`} />
          </div>
          {r.usd?.count > 0 && (
            <div className="grid g3">
              <Stat icon="fa-globe" label="Outside India (US$), all time" value={moneyIn(r.usd.allTime, "USD")} sub={`${num(r.usd.count)} payments · ${moneyIn(r.usd.month, "USD")} this month`} />
            </div>
          )}

          <div className="grid g-main">
            <div className="card"><div className="card-head"><h2>Daily</h2><p>last 30 days</p></div>
              <BarChart data={r.daily.map((d) => ({ label: shortDay(d.date), value: d.amount, sub: `${d.count} payment${d.count === 1 ? "" : "s"}` }))} format={compact} every={5} /></div>
            <div className="card"><div className="card-head"><h2>This month by plan</h2></div>
              {r.byPlan.length === 0 ? <Empty icon="fa-chart-pie" text="No payments this month yet." /> : (
                <div className="grid" style={{ gap: 10 }}>{r.byPlan.map((b) => (
                  <div key={`${b.plan}${b.cycle}`} className="row" style={{ justifyContent: "space-between" }}>
                    <div className="row"><PlanBadge plan={b.plan} /><span className="small muted">{b.cycle} · {b.count}×</span></div><b>{money(b.amount)}</b>
                  </div>))}</div>
              )}
            </div>
          </div>

          <div className="card"><div className="card-head"><h2>Month by month</h2><p>last 12 months</p></div>
            <BarChart data={r.monthly.map((m) => ({ label: shortMonth(m.month), value: m.amount, sub: `${m.count} payment${m.count === 1 ? "" : "s"}` }))} format={compact} height={200} /></div>
        </>
      )}

      <div className="card">
        <div className="card-head">
          <h2>All payments</h2>
          <button className="btn btn-sm" onClick={exportCsv} disabled={!pays.data?.payments?.length}><i className="fa-solid fa-file-csv" /> Download this page</button>
        </div>
        <div className="filters" style={{ marginBottom: 14 }}>
          <select className="select" value={plan} onChange={(e) => setPlan(e.target.value)} aria-label="Plan"><option value="">All plans</option><option value="standard">Standard</option><option value="premium">Premium</option></select>
          <div className="row"><label className="small muted" htmlFor="pf">From</label><input id="pf" className="input" type="date" style={{ width: 170 }} value={from} onChange={(e) => setFrom(e.target.value)} /></div>
          <div className="row"><label className="small muted" htmlFor="pt">To</label><input id="pt" className="input" type="date" style={{ width: 170 }} value={to} onChange={(e) => setTo(e.target.value)} /></div>
          {pays.data && <span className="muted small">Total for this filter: <b style={{ color: "#121212" }}>{money2(pays.data.sum)}</b>{pays.data.sumUsd > 0 && <> + <b style={{ color: "#121212" }}>{moneyIn(pays.data.sumUsd, "USD")}</b></>}</span>}
        </div>
        {pays.error ? <ErrorNote text={pays.error} onRetry={pays.reload} /> : pays.loading && !pays.data ? <Skeleton n={5} h={44} /> : !pays.data?.payments.length ? <Empty icon="fa-receipt" text="No payments in this range." /> : (
          <div className="table-wrap"><table className="stack">
            <thead><tr><th>When</th><th>Customer</th><th>Plan</th><th className="num">Amount</th><th>Payment id</th></tr></thead>
            <tbody>{pays.data.payments.map((p, i) => (
              <tr key={i}><td data-label="When" className="nowrap">{dateTime(p.paidAt)}</td><td data-label="Customer"><b>{p.name || "—"}</b><span className="sub">{p.email}</span></td>
                <td data-label="Plan"><PlanBadge plan={p.plan} /> <span className="sub">{p.cycle}</span></td><td data-label="Amount" className="num"><b>{moneyIn(p.amount, p.currency)}</b></td><td data-label="Payment id" className="small muted">{p.paymentId || date(p.paidAt)}</td></tr>
            ))}</tbody></table></div>
        )}
        {pays.data && <Pager page={pays.data.page} pages={pays.data.pages} total={pays.data.total} onPage={setPage} label="payments" />}
      </div>
    </>
  );
};

export default Revenue;

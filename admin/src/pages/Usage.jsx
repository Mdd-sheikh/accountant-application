import React from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { BarChart, LineChart } from "../components/Charts";
import { BarList, Empty, ErrorNote, Skeleton, Stat, useLoad } from "../components/ui";
import { ago, date, num, pct, shortDay } from "../format";

const Usage = () => {
  const nav = useNavigate();
  const { data, loading, error, reload } = useLoad(() => api.get("/usage").then((r) => r.data.usage), []);
  if (error) return <ErrorNote text={error} onRetry={reload} />;
  if (loading || !data) return <><div className="grid g4"><Skeleton h={90} n={4} /></div><Skeleton h={220} /></>;
  const u = data;

  return (
    <>
      <div className="page-head"><div><h1>Usage & growth</h1><p>How people actually use Bookwisely, where they get stuck, and who needs a nudge.</p></div></div>

      <div className="grid g4">
        <Stat icon="fa-bolt" label="Active today" value={num(u.active.today)} sub="people who used the app today" />
        <Stat icon="fa-calendar-week" label="Active in 7 days" value={num(u.active.week)} />
        <Stat icon="fa-calendar-days" label="Active in 30 days" value={num(u.active.month)} />
        <Stat icon="fa-file-invoice" label="Invoices created" value={`${num(u.invoices.today)} today`} sub={`${num(u.invoices.week)} this week · ${num(u.invoices.month)} this month`} />
      </div>

      <div className="grid g2">
        <div className="card"><div className="card-head"><h2>People active each day</h2><p>last 14 days</p></div>
          <LineChart data={u.activeSeries.map((d) => ({ label: shortDay(d.date), value: d.count }))} every={2} /></div>
        <div className="card"><div className="card-head"><h2>Invoices created</h2><p>last 30 days</p></div>
          <BarChart data={u.invoiceSeries.map((d) => ({ label: shortDay(d.date), value: d.count }))} every={5} /></div>
      </div>

      <div className="grid g2">
        <div className="card">
          <div className="card-head"><h2>Where people drop off</h2><p>share of everyone who signed up</p></div>
          <div className="bars">
            {u.funnel.map((f, i) => (
              <div key={f.key}>
                <div className="row small" style={{ justifyContent: "space-between" }}>
                  <span>{f.label}</span>
                  <b>{num(f.count)} <span className="muted">· {pct(f.count, u.funnel[0].count)}%{i > 0 ? ` · ${pct(f.count, u.funnel[i - 1].count)}% of the step before` : ""}</span></b>
                </div>
                <div className="bar-row" style={{ gridTemplateColumns: "1fr", marginTop: 4 }}><span className="track"><i className="fill" style={{ width: `${Math.max(2, pct(f.count, u.funnel[0].count))}%` }} /></span></div>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h2>What people do most</h2><p>actions in the last 30 days</p></div>
          {u.topActions.length === 0 ? <Empty icon="fa-hand-pointer" text="No activity recorded yet." /> : <BarList rows={u.topActions.map((a) => ({ label: a.action, value: a.count }))} format={num} />}
        </div>
      </div>

      <div className="grid g2">
        <div className="card">
          <div className="card-head"><h2>Most active users</h2><p>last 30 days</p></div>
          {u.topUsers.length === 0 ? <Empty icon="fa-fire" text="Nobody yet." /> : (
            <div className="table-wrap"><table className="stack"><thead><tr><th>User</th><th className="num">Actions</th><th>Last</th></tr></thead>
              <tbody>{u.topUsers.map((t) => (
                <tr key={t.id} className="click" onClick={() => nav(`/users?id=${t.id}`)}><td><b>{t.name}</b><span className="sub">{t.email}</span></td><td data-label="Actions" className="num"><b>{num(t.actions)}</b></td><td data-label="Last" className="small muted">{ago(t.last)}</td></tr>
              ))}</tbody></table></div>
          )}
        </div>
        <div className="card">
          <div className="card-head"><h2>Needs a nudge</h2><p>signed up 7+ days ago, no invoice yet</p></div>
          {u.dormant.length === 0 ? <Empty icon="fa-thumbs-up" text="Everyone has made an invoice." /> : (
            <div className="table-wrap"><table className="stack"><thead><tr><th>User</th><th>Joined</th><th>Last seen</th></tr></thead>
              <tbody>{u.dormant.map((d) => (
                <tr key={d.id} className="click" onClick={() => nav(`/users?id=${d.id}`)}><td><b>{d.name}</b><span className="sub">{d.email}</span></td><td data-label="Joined" className="small">{date(d.createdAt)}</td><td data-label="Last seen" className="small muted">{ago(d.lastSeenAt)}</td></tr>
              ))}</tbody></table></div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h2>Everything created so far</h2></div>
        <div className="chips">{Object.entries(u.totals).map(([k, v]) => <span key={k} className="badge">{k}: <b>{num(v)}</b></span>)}</div>
      </div>
    </>
  );
};

export default Usage;

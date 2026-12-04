import React from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import { BarChart, LineChart } from "../components/Charts";
import { Empty, ErrorNote, Skeleton, Stat, useLoad } from "../components/ui";
import { ago, date, money, moneyIn, num, pct, shortDay } from "../format";

const compact = (n) => (n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : n >= 1000 ? `₹${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `₹${Math.round(n)}`);

const Overview = () => {
  const nav = useNavigate();
  const { data, loading, error, reload } = useLoad(() => api.get("/overview").then((r) => r.data), []);
  const sys = useLoad(() => api.get("/system").then((r) => r.data), []);

  if (error) return <ErrorNote text={error} onRetry={reload} />;
  if (loading || !data) return <><div className="grid g4"><Skeleton h={90} n={4} /></div><Skeleton h={220} /></>;

  const { users, revenue: r, usage, recentUsers, recentPayments, recentActivity } = data;
  const funnel = usage.funnel;
  const notReady = (sys.data?.services || []).filter((s) => !s.ok && ["db", "razorpay", "mail", "cloudinary"].includes(s.key));
  const alerts = [
    users.expiringSoon > 0 && { icon: "fa-hourglass-half", text: `${users.expiringSoon} paid subscription${users.expiringSoon === 1 ? "" : "s"} expire in the next 7 days.`, to: "/subscriptions" },
    usage.dormant.length > 0 && { icon: "fa-user-clock", text: `${usage.dormant.length} people signed up over a week ago and never made an invoice.`, to: "/usage" },
    users.suspended > 0 && { icon: "fa-ban", text: `${users.suspended} account${users.suspended === 1 ? " is" : "s are"} suspended.`, to: "/users?status=suspended" },
    ...notReady.map((s) => ({ icon: "fa-triangle-exclamation", text: `${s.label}: ${s.note}`, to: "/system" })),
  ].filter(Boolean);

  return (
    <>
      <div className="page-head"><div><h1>Overview</h1><p>How Bookwise is doing, right now.</p></div></div>

      {alerts.length > 0 && (
        <div className="grid" style={{ gap: 10 }}>
          {alerts.map((a) => <Link key={a.text} to={a.to} className="alert" style={{ color: "inherit", textDecoration: "none" }}><i className={`fa-solid ${a.icon}`} /><div>{a.text}</div></Link>)}
        </div>
      )}

      <section aria-label="Money received">
        <div className="grid g4">
          <Stat icon="fa-sun" label="Today" value={money(r.today)} sub={`${r.counts.today} payment${r.counts.today === 1 ? "" : "s"} · yesterday ${money(r.yesterday)}`} />
          <Stat icon="fa-calendar-week" label="This week (from Mon)" value={money(r.week)} sub={`${r.counts.week} payment${r.counts.week === 1 ? "" : "s"}`} />
          <Stat icon="fa-calendar-days" label="This month" value={money(r.month)} sub={`last month ${money(r.lastMonth)}`} />
          <Stat icon="fa-calendar" label={`This year (${r.labels.fy})`} value={money(r.fy)} sub={`all time ${money(r.allTime)}`} />
        </div>
      </section>

      <section className="grid g4" aria-label="Users">
        <Stat icon="fa-users" label="Total users" value={num(users.total)} sub={`+${users.today} today · +${users.week} this week`} />
        <Stat icon="fa-bolt" label="Active today" value={num(usage.active.today)} sub={`${num(usage.active.week)} this week · ${num(usage.active.month)} this month`} />
        <Stat icon="fa-crown" label="Paid subscribers" value={num(users.paid.standard + users.paid.premium)} sub={`${users.paid.standard} Standard · ${users.paid.premium} Premium`} />
        <Stat icon="fa-arrow-trend-up" label="Monthly recurring (MRR)" value={money(r.mrr)} sub={`${money(r.arr)} a year`} />
      </section>

      <div className="grid g-main">
        <div className="card">
          <div className="card-head"><h2>Money received, last 30 days</h2><Link className="btn btn-sm" to="/revenue">Revenue details</Link></div>
          <BarChart data={r.daily.map((d) => ({ label: shortDay(d.date), value: d.amount, sub: `${d.count} payment${d.count === 1 ? "" : "s"}` }))} format={compact} every={5} />
        </div>
        <div className="card">
          <div className="card-head"><h2>Signup journey</h2></div>
          <div className="bars">
            {funnel.map((f) => (
              <div key={f.key}>
                <div className="row small" style={{ justifyContent: "space-between" }}><span>{f.label}</span><b>{num(f.count)} <span className="muted">· {pct(f.count, funnel[0].count)}%</span></b></div>
                <div className="bar-row" style={{ gridTemplateColumns: "1fr", marginTop: 4 }}><span className="track"><i className="fill" style={{ width: `${Math.max(2, pct(f.count, funnel[0].count))}%` }} /></span></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid g2">
        <div className="card">
          <div className="card-head"><h2>People active each day</h2><p>last 14 days</p></div>
          <LineChart data={usage.activeSeries.map((d) => ({ label: shortDay(d.date), value: d.count }))} every={2} />
        </div>
        <div className="card">
          <div className="card-head"><h2>New signups</h2><p>last 30 days</p></div>
          <BarChart data={usage.signupSeries.map((d) => ({ label: shortDay(d.date), value: d.count }))} every={5} height={170} />
        </div>
      </div>

      <div className="grid g3">
        <div className="card">
          <div className="card-head"><h2>Latest payments</h2></div>
          {recentPayments.length === 0 ? <Empty icon="fa-receipt" text="No payments yet." /> : (
            <ul className="timeline">{recentPayments.map((p, i) => <li key={i}><div><b>{p.currency === "USD" ? moneyIn(p.amount, "USD") : money(p.amount)}</b> · {p.name || "—"}<small>{p.plan} {p.cycle} · {ago(p.paidAt)}</small></div></li>)}</ul>
          )}
        </div>
        <div className="card">
          <div className="card-head"><h2>Newest users</h2><Link className="btn btn-sm" to="/users">All users</Link></div>
          {recentUsers.length === 0 ? <Empty icon="fa-user-plus" text="No users yet." /> : (
            <ul className="timeline">{recentUsers.map((u) => <li key={u._id} style={{ cursor: "pointer" }} onClick={() => nav(`/users?id=${u._id}`)}><div><b>{u.name}</b><small>{u.email || "—"} · {date(u.createdAt)}</small></div></li>)}</ul>
          )}
        </div>
        <div className="card">
          <div className="card-head"><h2>Live activity</h2><Link className="btn btn-sm" to="/activity">Feed</Link></div>
          {recentActivity.length === 0 ? <Empty icon="fa-clock" text="Nothing yet." /> : (
            <ul className="timeline">{recentActivity.map((a) => <li key={a._id}><div><b>{a.action}</b>{a.detail ? ` · ${a.detail}` : ""}<small>{a.account || "—"} · {ago(a.createdAt)}</small></div></li>)}</ul>
          )}
        </div>
      </div>
      <p className="small muted">Active-user counts build up from now: each person's "last seen" is recorded the first time they use the app after this update.</p>
    </>
  );
};

export default Overview;

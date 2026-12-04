import React, { useEffect, useState } from "react";
import api from "../api";
import PlanModal from "../components/PlanModal";
import { Empty, ErrorNote, Pager, PlanBadge, Skeleton, useLoad } from "../components/ui";
import { date, moneyIn } from "../format";
import { UserDrawer } from "./Users";

const TABS = [["active", "Active"], ["expiring", "Expiring in 7 days"], ["expired", "Expired"]];

const Subscriptions = () => {
  const [status, setStatus] = useState("active");
  const [plan, setPlan] = useState("");
  const [page, setPage] = useState(1);
  const [change, setChange] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => setPage(1), [status, plan]);
  const { data, loading, error, reload } = useLoad(() => api.get("/subscriptions", { params: { status, plan, page } }).then((r) => r.data), [status, plan, page]);

  return (
    <>
      <div className="page-head"><div><h1>Subscriptions</h1><p>Everyone on a paid plan. Change a plan, extend a trial, or follow up before it ends.</p></div></div>
      <div className="card">
        <div className="filters" style={{ justifyContent: "space-between" }}>
          <div className="tabs">{TABS.map(([k, l]) => <button key={k} className={`tab ${status === k ? "on" : ""}`} onClick={() => setStatus(k)}>{l}</button>)}</div>
          <select className="select" value={plan} onChange={(e) => setPlan(e.target.value)} aria-label="Plan"><option value="">Standard + Premium</option><option value="standard">Standard</option><option value="premium">Premium</option></select>
        </div>
        <div style={{ marginTop: 14 }}>
          {error ? <ErrorNote text={error} onRetry={reload} /> : loading && !data ? <Skeleton n={5} h={46} /> : !data?.subscriptions.length ? <Empty icon="fa-crown" text={status === "active" ? "No paid subscribers yet." : "Nothing here."} /> : (
            <div className="table-wrap"><table className="stack">
              <thead><tr><th>Customer</th><th>Plan</th><th>Started</th><th>Ends</th><th>Last payment</th><th /></tr></thead>
              <tbody>{data.subscriptions.map((s) => (
                <tr key={s.id}>
                  <td><button className="btn btn-sm" style={{ border: 0, background: "none", padding: 0, textAlign: "left", fontWeight: 700 }} onClick={() => setOpen(s.userId)}>{s.name}</button><span className="sub">{s.email}</span></td>
                  <td data-label="Plan"><PlanBadge plan={s.plan} /> <span className="sub">{s.cycle}</span></td>
                  <td data-label="Started">{date(s.start)}</td>
                  <td data-label="Ends">{date(s.end)}<span className="sub">{s.active ? `${s.daysLeft} day${s.daysLeft === 1 ? "" : "s"} left` : "expired"}</span></td>
                  <td data-label="Last payment">{s.lastPayment ? (s.lastPayment.source === "admin" ? "Set by admin" : moneyIn(s.lastPayment.amount, s.lastPayment.currency)) : "—"}</td>
                  <td><button className="btn btn-sm" onClick={() => setChange({ id: s.userId, name: s.name, email: s.email, plan: s.active ? s.plan : "free", cycle: s.cycle, planEnd: s.active ? s.end : null })}>Change</button></td>
                </tr>))}</tbody></table></div>
          )}
          {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="subscriptions" />}
        </div>
      </div>
      <PlanModal open={!!change} onClose={() => setChange(null)} user={change} onDone={reload} />
      {open && <UserDrawer id={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  );
};

export default Subscriptions;

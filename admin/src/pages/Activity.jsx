import React, { useEffect, useState } from "react";
import api from "../api";
import { Empty, ErrorNote, Pager, Skeleton, useDebounced, useLoad } from "../components/ui";
import { ago, dateTime } from "../format";
import { UserDrawer } from "./Users";

/** What customers are doing, newest first (from the activity log). */
const Activity = () => {
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  useEffect(() => setPage(1), [q]);
  const { data, loading, error, reload } = useLoad(() => api.get("/activity", { params: { search: q, page, limit: 30 } }).then((r) => r.data), [q, page]);

  return (
    <>
      <div className="page-head"><div><h1>Activity feed</h1><p>Every change customers and their teams make: invoices, payments, customers, settings. Kept for a year.</p></div>
        <button className="btn" onClick={reload}><i className="fa-solid fa-rotate" /> Refresh</button></div>
      <div className="card">
        <div className="filters"><input className="input" placeholder="Search an action, detail or person" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search activity" /></div>
        <div style={{ marginTop: 14 }}>
          {error ? <ErrorNote text={error} onRetry={reload} /> : loading && !data ? <Skeleton n={8} h={40} /> : !data?.items.length ? <Empty icon="fa-clock" text="No activity found." /> : (
            <div className="table-wrap"><table className="stack">
              <thead><tr><th>When</th><th>Account</th><th>Who</th><th>What</th></tr></thead>
              <tbody>{data.items.map((a) => (
                <tr key={a._id}>
                  <td data-label="When" className="nowrap"><span title={dateTime(a.createdAt)}>{ago(a.createdAt)}</span></td>
                  <td data-label="Account"><button style={{ border: 0, background: "none", padding: 0, fontWeight: 700, textAlign: "left", color: "#485EB0" }} onClick={() => setOpen(a.userId)}>{a.account}</button><span className="sub">{a.email}</span></td>
                  <td data-label="Who">{a.actorName || "—"}{a.actorRole && a.actorRole !== "owner" && <span className="sub">{a.actorRole}</span>}</td>
                  <td data-label="What"><b>{a.action}</b>{a.detail && <span className="sub">{a.detail}</span>}</td>
                </tr>))}</tbody></table></div>
          )}
          {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="events" />}
        </div>
      </div>
      {open && <UserDrawer id={open} onClose={() => setOpen(null)} />}
    </>
  );
};

export default Activity;

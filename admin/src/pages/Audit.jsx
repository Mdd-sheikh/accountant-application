import React, { useState } from "react";
import api from "../api";
import { Empty, ErrorNote, Pager, Skeleton, useLoad } from "../components/ui";
import { dateTime } from "../format";

/** Everything the admin has changed: plans, suspensions, prices, articles, announcements. */
const Audit = () => {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useLoad(() => api.get("/audit", { params: { page, limit: 30 } }).then((r) => r.data), [page]);
  return (
    <>
      <div className="page-head"><div><h1>Audit log</h1><p>A record of every change made from this dashboard, kept for two years.</p></div></div>
      <div className="card">
        {error ? <ErrorNote text={error} onRetry={reload} /> : loading && !data ? <Skeleton n={6} h={42} /> : !data?.items.length ? <Empty icon="fa-list-check" text="No changes recorded yet." /> : (
          <div className="table-wrap"><table className="stack">
            <thead><tr><th>When</th><th>Who</th><th>What</th></tr></thead>
            <tbody>{data.items.map((a) => (
              <tr key={a._id}><td data-label="When" className="nowrap">{dateTime(a.createdAt)}</td><td data-label="Who" className="small">{a.adminEmail}{a.ip && <span className="sub">{a.ip}</span>}</td><td data-label="What"><b>{a.action}</b>{a.detail && <span className="sub">{a.detail}</span>}</td></tr>
            ))}</tbody></table></div>
        )}
        {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} label="entries" />}
      </div>
    </>
  );
};

export default Audit;

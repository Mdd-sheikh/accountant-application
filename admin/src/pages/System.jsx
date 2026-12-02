import React from "react";
import api, { API_URL, errorText } from "../api";
import { ErrorNote, Skeleton, useLoad, useToast } from "../components/ui";

const System = () => {
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(() => api.get("/system").then((r) => r.data), []);
  if (error) return <ErrorNote text={error} onRetry={reload} />;
  if (loading && !data) return <Skeleton n={6} h={54} />;

  const reloadSettings = async () => {
    try { await api.post("/reload"); toast("Plan settings reloaded from the database"); reload(); }
    catch (err) { toast(errorText(err), "err"); }
  };
  const bad = data.services.filter((s) => !s.ok).length;

  return (
    <>
      <div className="page-head"><div><h1>System health</h1><p>Which services this server can use right now. Settings like these live in the server's environment (Render), never in this dashboard.</p></div>
        <div className="row"><button className="btn" onClick={reloadSettings}><i className="fa-solid fa-rotate" /> Reload plan settings</button><button className="btn" onClick={reload}><i className="fa-solid fa-heart-pulse" /> Check again</button></div></div>

      <div className={`alert ${bad ? "" : ""}`}><i className={`fa-solid ${bad ? "fa-triangle-exclamation" : "fa-circle-check"}`} /><div>{bad ? `${bad} service${bad === 1 ? "" : "s"} need attention.` : "Everything this app depends on is working."}</div></div>

      <div className="card">
        <div className="table-wrap"><table className="stack">
          <thead><tr><th>Service</th><th>Status</th><th>Details</th></tr></thead>
          <tbody>{data.services.map((s) => (
            <tr key={s.key}><td><b>{s.label}</b></td><td data-label="Status">{s.ok ? <span className="badge solid"><i className="fa-solid fa-check" /> Working</span> : <span className="badge line"><i className="fa-solid fa-xmark" /> Not ready</span>}</td><td data-label="Details" className="small muted">{s.note}</td></tr>
          ))}</tbody></table></div>
      </div>

      <div className="grid g2">
        <div className="card"><h2 style={{ marginBottom: 10 }}>Server</h2>
          <div className="kv"><div><small>Environment</small><b>{data.server.env}</b></div><div><small>Node</small><b>{data.server.node}</b></div><div><small>Uptime</small><b>{data.server.uptimeHours} h</b></div><div><small>Memory</small><b>{data.server.memoryMb} MB</b></div></div></div>
        <div className="card"><h2 style={{ marginBottom: 10 }}>This dashboard</h2>
          <div className="kv"><div><small>Talking to</small><b>{API_URL}</b></div><div><small>Plan limits enforced</small><b>{data.plansEnforced ? "Yes" : "No (payments not configured)"}</b></div></div></div>
      </div>
    </>
  );
};

export default System;

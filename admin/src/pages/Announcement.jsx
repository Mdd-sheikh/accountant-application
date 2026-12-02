import React, { useEffect, useState } from "react";
import api, { errorText } from "../api";
import { ErrorNote, Skeleton, useLoad, useToast } from "../components/ui";

/** A thin bar shown at the top of the website and the app, for offers, news or planned downtime. */
const Announcement = () => {
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(() => api.get("/announcement").then((r) => r.data.announcement), []);
  const [a, setA] = useState({ active: false, text: "", link: "", linkLabel: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setA({ active: false, text: "", link: "", linkLabel: "", ...data }); }, [data]);

  if (error) return <ErrorNote text={error} onRetry={reload} />;
  if (loading && !data) return <Skeleton n={3} h={70} />;

  const save = async (active) => {
    setBusy(true);
    try { await api.put("/announcement", { ...a, active }); toast(active ? "Announcement is live on the website and in the app" : "Announcement turned off"); setA((x) => ({ ...x, active })); }
    catch (err) { toast(errorText(err), "err"); } finally { setBusy(false); }
  };

  return (
    <>
      <div className="page-head"><div><h1>Announcement bar</h1><p>Tell everyone something: a new feature, an offer, or planned maintenance. It appears at the top of the website and inside the app.</p></div>
        <span className={`badge ${a.active ? "solid" : "soft"}`}>{a.active ? "Live now" : "Off"}</span></div>

      <div className="grid g-main">
        <div className="card">
          <div className="grid" style={{ gap: 14 }}>
            <div className="field"><label htmlFor="an-t">Message</label><input id="an-t" className="input" maxLength={200} value={a.text} onChange={(e) => setA({ ...a, text: e.target.value })} placeholder="e.g. New: create invoices by voice. Try it free." /><small>{a.text.length}/200</small></div>
            <div className="form-grid">
              <div className="field"><label htmlFor="an-l">Link (optional)</label><input id="an-l" className="input" value={a.link} onChange={(e) => setA({ ...a, link: e.target.value })} placeholder="https://… or /blog" /></div>
              <div className="field"><label htmlFor="an-ll">Link text</label><input id="an-ll" className="input" maxLength={30} value={a.linkLabel} onChange={(e) => setA({ ...a, linkLabel: e.target.value })} placeholder="Learn more" /></div>
            </div>
            <div className="row">
              <button className="btn btn-primary" onClick={() => save(true)} disabled={busy || !a.text.trim()}>{a.active ? "Update live announcement" : "Publish announcement"}</button>
              {a.active && <button className="btn" onClick={() => save(false)} disabled={busy}>Turn off</button>}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h2>Preview</h2></div>
          {a.text.trim() ? <div className="bar-preview">{a.text}{a.link && <a href={a.link} onClick={(e) => e.preventDefault()}>{a.linkLabel || "Learn more"}</a>}</div> : <p className="small muted">Type a message to see it here.</p>}
          <p className="small muted" style={{ marginTop: 12 }}>Visitors can close it. It comes back when you change the message.</p>
        </div>
      </div>
    </>
  );
};

export default Announcement;

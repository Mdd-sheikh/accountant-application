import React, { useEffect, useState } from "react";
import api, { errorText } from "../api";
import { ErrorNote, Modal, ResultDialog, Skeleton, Stat, useLoad, useToast } from "../components/ui";
import { num } from "../format";

/** "We miss you" emails: a friendly nudge to people who signed up but have not used Bookwisely for a while. */
const Winback = () => {
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(() => api.get("/winback").then((r) => r.data), []);
  const [s, setS] = useState({ enabled: false, inactiveDays: 7, cooldownDays: 14, maxEmails: 3 });
  const [busy, setBusy] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState(null);
  useEffect(() => { if (data?.settings) setS(data.settings); }, [data]);

  if (error) return <ErrorNote text={error} onRetry={reload} />;
  if (loading && !data) return <Skeleton n={4} h={80} />;

  const save = async (enabled) => {
    setBusy("save");
    try { await api.put("/winback", { ...s, enabled }); toast(enabled ? "Reminder emails are ON" : "Settings saved"); reload(); }
    catch (err) { toast(errorText(err), "err"); } finally { setBusy(""); }
  };
  const test = async (variant) => {
    setBusy("test");
    try { const r = await api.post("/winback/test", { variant }); setResult({ ok: true, title: "Email sent", message: r.data.message }); }
    catch (err) { setResult({ ok: false, title: "Email not sent", message: errorText(err) }); } finally { setBusy(""); }
  };
  const sendNow = async () => {
    setBusy("send");
    try {
      const { sent, failed } = (await api.post("/winback/send", { limit: 50 })).data;
      const plural = (n) => `${n} email${n === 1 ? "" : "s"}`;
      setConfirm(false); reload();
      if (sent === 0 && failed === 0) setResult({ ok: false, title: "Nothing was sent", message: "Nobody was due an email right now." });
      else if (sent === 0) setResult({ ok: false, title: "Email not sent", message: `${plural(failed)} failed. Check the SMTP settings on the server.` });
      else setResult({ ok: true, title: "Emails sent", message: `${plural(sent)} sent successfully${failed ? `, ${failed} failed.` : "."}` });
    } catch (err) { setConfirm(false); setResult({ ok: false, title: "Email not sent", message: errorText(err) }); } finally { setBusy(""); }
  };
  const field = (key, label, hint, min, max) => (
    <div className="field">
      <label htmlFor={`wb-${key}`}>{label}</label>
      <input id={`wb-${key}`} className="input" type="number" min={min} max={max} value={s[key]} onChange={(e) => setS({ ...s, [key]: e.target.value })} />
      <small className="muted">{hint}</small>
    </div>
  );
  const live = data.settings.enabled;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Win-back emails</h1>
          <p>Remind people who signed up but have not used Bookwisely lately. Every email has a one-click unsubscribe link, and nobody is emailed again after using it.</p>
          <span className={`badge ${live ? "solid" : "soft"}`}>{live ? "Automatic: ON" : "Automatic: OFF"}</span>
        </div>
      </div>

      {!data.mailReady && (
        <div className="card" style={{ marginBottom: 16 }}>
          <b>Email is not set up on the server.</b>
          <p className="small muted">Set SMTP_HOST, SMTP_USER and SMTP_PASS on Render. Until then nothing can be sent.</p>
        </div>
      )}

      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Stat icon="fa-user-clock" label="Due an email now" value={num(data.eligible)} sub="inactive, with an email" />
        <Stat icon="fa-paper-plane" label="Sent in last 7 days" value={num(data.sentLast7Days)} />
        <Stat icon="fa-envelope" label="Sent in total" value={num(data.sentTotal)} />
        <Stat icon="fa-ban" label="Unsubscribed" value={num(data.optedOut)} />
      </div>

      <div className="grid g-main">
        <div className="card">
          <div className="card-head"><h2>Rules</h2></div>
          <div className="form-grid">
            {field("inactiveDays", "Not seen for (days)", "People quiet for this long get an email.", 3, 90)}
            {field("cooldownDays", "Wait between emails (days)", "Never more often than this.", 7, 90)}
            {field("maxEmails", "Most emails per person", "Then we stop for good.", 1, 6)}
          </div>
          <p className="small muted" style={{ marginTop: 10 }}>
            Only account owners with an email address are emailed, never team members or suspended accounts. Automatic emails go out in daytime India hours (10am to 8pm), in small batches.
            Active-user tracking started on {new Date(data.settings.trackingSince).toLocaleDateString("en-IN")}, so people with no recorded visit are counted as inactive only once that many days have passed.
          </p>
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn btn-primary" onClick={() => save(true)} disabled={!!busy}>{live ? "Save and keep ON" : "Save and turn ON"}</button>
            <button className="btn" onClick={() => save(live)} disabled={!!busy}>Save only</button>
            {live && <button className="btn" onClick={() => save(false)} disabled={!!busy}>Turn OFF</button>}
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h2>Try it first</h2></div>
          <p className="small muted">Send a sample to your own admin email. Nothing changes for any user.</p>
          <div className="row" style={{ marginBottom: 16 }}>
            <button className="btn" onClick={() => test("new")} disabled={!!busy || !data.mailReady}>Sample: never made an invoice</button>
            <button className="btn" onClick={() => test("active")} disabled={!!busy || !data.mailReady}>Sample: has invoices</button>
          </div>
          <div className="card-head"><h2>Send now</h2></div>
          <p className="small muted">Emails up to 50 people who are due right now, even if automatic sending is off.</p>
          <button className="btn btn-primary" onClick={() => setConfirm(true)} disabled={!!busy || !data.mailReady || data.eligible === 0}>Send to {Math.min(50, data.eligible)} people now</button>
        </div>
      </div>

      <Modal
        open={confirm}
        onClose={() => !busy && setConfirm(false)}
        title="Send these emails now?"
        footer={<><button className="btn" onClick={() => setConfirm(false)}>Cancel</button><button className="btn btn-primary" onClick={sendNow} disabled={!!busy}>{busy === "send" ? "Sending…" : "Send emails"}</button></>}
      >
        <p>This emails up to <b>{Math.min(50, data.eligible)}</b> real users who have not been seen for {data.settings.inactiveDays} days or more. Emails cannot be unsent. Have you sent yourself a sample and checked it?</p>
      </Modal>
      <ResultDialog open={!!result} ok={result?.ok} title={result?.title} message={result?.message} onClose={() => setResult(null)} />
    </>
  );
};

export default Winback;

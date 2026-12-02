import React, { useEffect, useState } from "react";
import api, { errorText } from "../api";
import { Modal, useToast } from "./ui";
import { date } from "../format";

const DURATIONS = [
  { key: "default", label: "One billing period (30 days monthly, 1 year yearly)" },
  { key: "7", label: "7 days (a short trial)" },
  { key: "30", label: "30 days" },
  { key: "90", label: "90 days" },
  { key: "365", label: "1 year" },
  { key: "date", label: "Until a date I choose" },
];

/** Change a customer's plan: pick the plan, how long it lasts, and leave a note for the record. */
const PlanModal = ({ open, onClose, user, onDone }) => {
  const toast = useToast();
  const [plan, setPlan] = useState("premium");
  const [cycle, setCycle] = useState("monthly");
  const [duration, setDuration] = useState("default");
  const [endDate, setEndDate] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setPlan(user.plan && user.plan !== "free" ? user.plan : "premium");
    setCycle(user.cycle || "monthly"); setDuration("default"); setEndDate(""); setNote("");
  }, [open, user]);

  if (!user) return null;
  const paid = plan !== "free";

  const save = async () => {
    const body = { plan, note };
    if (paid) {
      body.cycle = cycle;
      if (duration === "date") { if (!endDate) return toast("Pick the end date", "err"); body.endDate = endDate; }
      else if (duration !== "default") body.days = Number(duration);
    }
    setBusy(true);
    try {
      const { data } = await api.put(`/users/${user.id}/plan`, body);
      toast(plan === "free" ? `${user.name} is now on the Free plan` : `${user.name} is on ${plan} until ${date(data.end)}`);
      onDone?.();
      onClose();
    } catch (err) { toast(errorText(err), "err"); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={() => !busy && onClose()} title="Change subscription plan"
      footer={<><button className="btn" onClick={onClose} disabled={busy}>Cancel</button><button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? "Saving…" : "Apply change"}</button></>}>
      <div className="alert"><i className="fa-solid fa-user" /><div><b>{user.name}</b><div className="small muted">{user.email || "No email"} · now on <b>{user.plan || "free"}</b>{user.planEnd ? ` until ${date(user.planEnd)}` : ""}</div></div></div>

      <div className="field"><label htmlFor="pm-plan">New plan</label>
        <select id="pm-plan" className="select" value={plan} onChange={(e) => setPlan(e.target.value)}>
          <option value="free">Free (ends their paid plan now)</option>
          <option value="standard">Standard</option>
          <option value="premium">Premium</option>
        </select>
      </div>

      {paid && (
        <>
          <div className="form-grid">
            <div className="field"><label htmlFor="pm-cycle">Billing cycle</label>
              <select id="pm-cycle" className="select" value={cycle} onChange={(e) => setCycle(e.target.value)}><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select>
            </div>
            <div className="field"><label htmlFor="pm-dur">How long</label>
              <select id="pm-dur" className="select" value={duration} onChange={(e) => setDuration(e.target.value)}>{DURATIONS.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}</select>
            </div>
          </div>
          {duration === "date" && <div className="field"><label htmlFor="pm-date">Ends on</label><input id="pm-date" type="date" className="input" min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} value={endDate} onChange={(e) => setEndDate(e.target.value)} /></div>}
        </>
      )}

      <div className="field"><label htmlFor="pm-note">Note (kept in the audit log)</label>
        <input id="pm-note" className="input" maxLength={200} placeholder="e.g. Gift for early feedback, or refund for failed payment" value={note} onChange={(e) => setNote(e.target.value)} />
        <small>A plan you set here is free for the customer and is not counted as revenue.</small>
      </div>
    </Modal>
  );
};

export default PlanModal;

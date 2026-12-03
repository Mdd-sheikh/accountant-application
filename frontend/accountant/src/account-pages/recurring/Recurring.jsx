import React, { useCallback, useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./Recurring.css";
import { Context } from "../../context/Context";
import Modal from "../components/Modal";
import { apiError, authHeaders, formatDate, formatINR } from "../../utils/format";
import { isPlanError } from "../../utils/planBus";

const FREQ = { weekly: "Every week", monthly: "Every month", quarterly: "Every 3 months", yearly: "Every year" };

const Recurring = () => {
  const { API_URL, loadAllData } = useContext(Context);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const { data } = await axios.get(`${API_URL}/recurring/list`, authHeaders());
      setList(data.recurring || []);
    } catch (err) { setError(apiError(err, "Could not load schedules")); } finally { setLoading(false); }
  }, [API_URL]);
  useEffect(() => { load(); }, [load]);

  const toggle = async (r) => {
    setBusy(r._id);
    try {
      await axios.patch(`${API_URL}/recurring/toggle/${r._id}`, {}, authHeaders());
      toast.success(r.active ? "Schedule paused" : "Schedule resumed");
      load();
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(""); }
  };

  const runNow = async (r) => {
    setBusy(r._id);
    try {
      const { data } = await axios.post(`${API_URL}/recurring/run/${r._id}`, {}, authHeaders());
      toast.success(`Invoice ${data.invoiceNumber} created`);
      await loadAllData(); load();
    } catch (err) { if (!isPlanError(err)) toast.error(apiError(err)); } finally { setBusy(""); }
  };

  const saveEdit = async () => {
    setBusy("edit");
    try {
      await axios.put(`${API_URL}/recurring/update/${editing._id}`, {
        frequency: editing.frequency, dueDays: editing.dueDays, emailCustomer: editing.emailCustomer,
        endDate: editing.endDate || null, nextRunDate: editing.nextRunDate,
      }, authHeaders());
      toast.success("Schedule updated"); setEditing(null); load();
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(""); }
  };

  const confirmDelete = async () => {
    setBusy("del");
    try {
      await axios.delete(`${API_URL}/recurring/delete/${deleting._id}`, authHeaders());
      toast.success("Schedule deleted"); setDeleting(null); load();
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(""); }
  };

  const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");

  return (
    <div className="rec">
      <div className="ac-page-head">
        <div>
          <h1>Recurring invoices</h1>
          <p>Bill retainers and subscriptions automatically. Turn on "Repeat this invoice" when you create an invoice.</p>
        </div>
        <div className="ac-actions">
          <Link to="/503/invoice/create" className="ac-btn ac-btn-primary"><i className="fa-solid fa-plus" /> New invoice</Link>
        </div>
      </div>

      {loading ? <div className="ac-skel" style={{ height: 220 }} /> : error ? (
        <div className="ac-card ac-empty"><i className="fa-solid fa-triangle-exclamation" /><strong>Couldn't load schedules</strong><p>{error}</p><button className="ac-btn ac-btn-primary" style={{ marginTop: 12 }} onClick={load}>Try again</button></div>
      ) : list.length === 0 ? (
        <div className="ac-card ac-empty">
          <i className="fa-solid fa-arrows-rotate" />
          <strong>No recurring invoices yet</strong>
          <p>Create an invoice and tick "Repeat this invoice". Bookwisely will issue the next ones for you on schedule.</p>
          <Link to="/503/invoice/create" className="ac-btn ac-btn-primary" style={{ marginTop: 14 }}>Create an invoice</Link>
        </div>
      ) : (
        <div className="rec-grid">
          {list.map((r) => (
            <article key={r._id} className={`ac-card rec-card ${r.active ? "" : "paused"}`}>
              <div className="rec-top">
                <div>
                  <h3>{r.customerName || r.title}</h3>
                  <span className="rec-freq"><i className="fa-solid fa-arrows-rotate" /> {FREQ[r.frequency]}</span>
                </div>
                <span className={`ac-badge ${r.active ? "ac-badge-green" : "ac-badge-grey"}`}>{r.active ? "Active" : r.endDate && new Date(r.endDate) < new Date() ? "Finished" : "Paused"}</span>
              </div>

              <div className="rec-amount">{formatINR(r.amount)}<small> per invoice</small></div>

              <dl className="rec-meta">
                <div><dt>Next invoice</dt><dd>{r.active ? formatDate(r.nextRunDate) : "—"}</dd></div>
                <div><dt>Issued so far</dt><dd>{r.generatedCount}</dd></div>
                <div><dt>Last invoice</dt><dd>{r.lastInvoiceNumber || "—"}</dd></div>
                <div><dt>Ends</dt><dd>{r.endDate ? formatDate(r.endDate) : "Never"}</dd></div>
              </dl>

              {r.lastError && <p className="rec-error"><i className="fa-solid fa-circle-exclamation" /> Last run failed: {r.lastError}</p>}

              <div className="rec-actions">
                <button className="ac-btn ac-btn-ghost ac-btn-sm" onClick={() => runNow(r)} disabled={!r.active || busy === r._id}><i className="fa-solid fa-bolt" /> Run now</button>
                <button className="ac-btn ac-btn-ghost ac-btn-sm" onClick={() => toggle(r)} disabled={busy === r._id}><i className={`fa-solid ${r.active ? "fa-pause" : "fa-play"}`} /> {r.active ? "Pause" : "Resume"}</button>
                <button className="ac-btn ac-btn-ghost ac-btn-sm" onClick={() => setEditing({ ...r, endDate: day(r.endDate), nextRunDate: day(r.nextRunDate) })}><i className="fa-solid fa-pen" /> Edit</button>
                <button className="ac-icon-btn danger" title="Delete schedule" onClick={() => setDeleting(r)}><i className="fa-solid fa-trash" /></button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={() => busy !== "edit" && setEditing(null)} title="Edit schedule"
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setEditing(null)}>Cancel</button><button className="ac-btn ac-btn-primary" onClick={saveEdit} disabled={busy === "edit"}>{busy === "edit" ? "Saving…" : "Save"}</button></>}>
        {editing && (
          <div className="ac-form-grid">
            <div className="ac-field"><label htmlFor="rc-f">Repeat</label>
              <select id="rc-f" className="ac-select" value={editing.frequency} onChange={(e) => setEditing({ ...editing, frequency: e.target.value })}>
                {Object.entries(FREQ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select></div>
            <div className="ac-field"><label htmlFor="rc-d">Payment due after (days)</label>
              <input id="rc-d" type="number" min="0" max="365" className="ac-input" value={editing.dueDays} onChange={(e) => setEditing({ ...editing, dueDays: e.target.value })} /></div>
            <div className="ac-field"><label htmlFor="rc-n">Next invoice on</label>
              <input id="rc-n" type="date" className="ac-input" value={editing.nextRunDate} onChange={(e) => setEditing({ ...editing, nextRunDate: e.target.value })} /></div>
            <div className="ac-field"><label htmlFor="rc-e">Stop after (optional)</label>
              <input id="rc-e" type="date" className="ac-input" value={editing.endDate} onChange={(e) => setEditing({ ...editing, endDate: e.target.value })} /></div>
            <label className="de-check span-2">
              <input type="checkbox" checked={!!editing.emailCustomer} onChange={(e) => setEditing({ ...editing, emailCustomer: e.target.checked })} />
              Email each new invoice to the customer (needs email set up on the server)
            </label>
          </div>
        )}
      </Modal>

      <Modal open={!!deleting} onClose={() => busy !== "del" && setDeleting(null)} title="Delete this schedule?" width={440}
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setDeleting(null)}>Keep it</button><button className="ac-btn ac-btn-danger" onClick={confirmDelete} disabled={busy === "del"}>{busy === "del" ? "Deleting…" : "Delete"}</button></>}>
        <p className="inv-hint">No more invoices will be created for <b>{deleting?.customerName || deleting?.title}</b>. Invoices already issued stay as they are.</p>
      </Modal>
    </div>
  );
};

export default Recurring;

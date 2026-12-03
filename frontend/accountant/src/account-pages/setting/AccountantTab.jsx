import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import Modal from "../components/Modal";
import { apiError, authHeaders, formatDate } from "../../utils/format";

/** Give the accountant a read-only link instead of exporting and emailing files every month. */
const AccountantTab = ({ API_URL }) => {
  const [status, setStatus] = useState(null);           // { active, expiresAt }
  const [days, setDays] = useState(30);
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState(null);             // { link, expiresAt } — shown once, right after creating
  const [confirmOff, setConfirmOff] = useState(false);

  const load = useCallback(() => {
    axios.get(`${API_URL}/user/accountant-link`, authHeaders()).then((r) => setStatus(r.data)).catch(() => setStatus({ active: false }));
  }, [API_URL]);
  useEffect(() => { load(); }, [load]);

  const create = async () => {
    setBusy(true);
    try {
      const { data } = await axios.post(`${API_URL}/user/accountant-link`, { days }, authHeaders());
      setFresh({ link: `${window.location.origin}/ca/${data.token}`, expiresAt: data.expiresAt });
      load();
    } catch (err) { toast.error(apiError(err, "Could not create the link")); } finally { setBusy(false); }
  };

  const revoke = async () => {
    setBusy(true);
    try {
      await axios.delete(`${API_URL}/user/accountant-link`, authHeaders());
      toast.success("The accountant link no longer works");
      setFresh(null); setConfirmOff(false); load();
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(false); }
  };

  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); toast.success("Link copied"); }
    catch { toast.error("Copy failed. Select the link and copy it manually."); }
  };

  const message = fresh ? `Hello, here is a read-only view of our books on Bookwisely (valid until ${formatDate(fresh.expiresAt)}):\n${fresh.link}` : "";

  return (
    <section className="ac-card st-card">
      <h2>Accountant access</h2>
      <p className="st-sub">Send your CA one link instead of exporting files every month. They see sales, credit notes, purchases, expenses and GST by month, can download CSVs, and cannot change anything or log in.</p>

      {!status ? <div className="ac-skel" style={{ height: 90 }} /> : (
        <>
          {fresh && (
            <div className="ca-fresh">
              <b><i className="fa-solid fa-circle-check" /> Link ready. Copy it now, it can't be shown again.</b>
              <div className="sh-link">
                <input className="ac-input" readOnly value={fresh.link} onFocus={(e) => e.target.select()} aria-label="Accountant link" />
                <button className="ac-btn ac-btn-primary" onClick={() => copy(fresh.link)}><i className="fa-regular fa-copy" /> Copy</button>
              </div>
              <div className="ca-send">
                <a className="ac-btn ac-btn-ghost ac-btn-sm" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-whatsapp" /> Send on WhatsApp</a>
                <a className="ac-btn ac-btn-ghost ac-btn-sm" href={`mailto:?subject=${encodeURIComponent("Read-only access to our books")}&body=${encodeURIComponent(message)}`}><i className="fa-solid fa-envelope" /> Email it</a>
              </div>
            </div>
          )}

          {status.active ? (
            <div className="ca-status on">
              <div><b>Link is active</b><small>Expires {formatDate(status.expiresAt)}. Creating a new link replaces this one.</small></div>
              <button className="ac-btn ac-btn-ghost" onClick={() => setConfirmOff(true)} disabled={busy}>Turn off</button>
            </div>
          ) : !fresh && <div className="ca-status"><div><b>No active link</b><small>Your accountant can't see anything right now.</small></div></div>}

          <div className="ca-create">
            <label htmlFor="ca-days">{status.active ? "Replace it with a new link valid for" : "Create a link valid for"}</label>
            <select id="ca-days" className="ac-select" value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option>
            </select>
            <button className="ac-btn ac-btn-primary" onClick={create} disabled={busy}>{busy ? "Working…" : status.active ? "Create new link" : "Create link"}</button>
          </div>
          <p className="st-sub" style={{ marginTop: 12 }}>Anyone who has the link can view your figures until it expires or you turn it off, so send it only to people you trust.</p>
        </>
      )}

      <Modal open={confirmOff} onClose={() => !busy && setConfirmOff(false)} title="Turn off the accountant link?" width={440}
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setConfirmOff(false)}>Keep it</button><button className="ac-btn ac-btn-danger" onClick={revoke} disabled={busy}>{busy ? "Turning off…" : "Turn off"}</button></>}>
        <p className="inv-hint">The link stops working straight away. You can create a new one whenever you like.</p>
      </Modal>
    </section>
  );
};

export default AccountantTab;

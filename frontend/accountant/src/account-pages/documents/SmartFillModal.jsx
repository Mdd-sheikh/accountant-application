import React, { useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import Modal from "../components/Modal";
import { Context } from "../../context/Context";
import { apiError, authHeaders } from "../../utils/format";
import { isPlanError } from "../../utils/planBus";

const SAMPLE = `Bill to Sharma Traders
2 x Blue Widget @ 500
Consulting - 5000
GST 18%, due in 15 days`;

/**
 * "Smart fill": paste a WhatsApp message, or add a photo / PDF of a bill, and the server reads the
 * customer, items, GST and payment terms. Nothing is saved — the result is loaded into the editor to review.
 */
const SmartFillModal = ({ open, onClose, onApply }) => {
  const { API_URL } = useContext(Context);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pick = useRef(null);

  useEffect(() => { if (open) { setError(""); setBusy(false); } }, [open]);

  const choose = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!/^(image\/(jpeg|png|webp|gif)|application\/pdf)$/.test(f.type)) return setError("Please choose a photo (JPG, PNG, WebP) or a PDF.");
    if (f.size > 5 * 1024 * 1024) return setError("That file is too large — 5 MB is the limit.");
    setError(""); setFile(f);
  };

  const read = async () => {
    if (!text.trim() && !file) return setError("Paste the message or add a photo first.");
    setBusy(true); setError("");
    try {
      const body = new FormData();
      if (text.trim()) body.append("text", text.trim());
      if (file) body.append("file", file);
      const { data } = await axios.post(`${API_URL}/smart/parse-invoice`, body, { ...authHeaders(), timeout: 70000 });
      onApply(data.draft, { mode: data.mode, note: data.note });
      setText(""); setFile(null);
    } catch (err) {
      if (isPlanError(err)) return onClose();                // the upgrade popup explains this one
      setError(err.response?.data?.message || apiError(err, "We couldn't read that. Please try again."));
    } finally { setBusy(false); }
  };

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      title="Smart fill"
      width={600}
      footer={
        <>
          <button className="ac-btn ac-btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="ac-btn ac-btn-primary" onClick={read} disabled={busy || (!text.trim() && !file)}>
            {busy ? <><i className="fa-solid fa-spinner fa-spin" /> Reading…</> : <><i className="fa-solid fa-wand-magic-sparkles" /> Fill the invoice</>}
          </button>
        </>
      }
    >
      <p className="sf-lead">Paste a WhatsApp message or an order, or add a photo of a handwritten list or a bill. We'll fill in the customer, items and GST — you check everything before saving.</p>

      <div className="ac-field">
        <label htmlFor="sf-text">Message or order</label>
        <textarea id="sf-text" className="ac-textarea" rows={6} maxLength={8000} value={text} onChange={(e) => setText(e.target.value)} placeholder={SAMPLE} disabled={busy} />
        <button type="button" className="sf-link" onClick={() => setText(SAMPLE)} disabled={busy}>Use an example</button>
      </div>

      <div className="sf-file">
        <input ref={pick} type="file" accept="image/*,application/pdf" onChange={choose} hidden />
        {file ? (
          <div className="sf-chosen">
            <i className={`fa-solid ${file.type === "application/pdf" ? "fa-file-pdf" : "fa-image"}`} />
            <span>{file.name}</span>
            <button type="button" onClick={() => setFile(null)} aria-label="Remove file" disabled={busy}><i className="fa-solid fa-xmark" /></button>
          </div>
        ) : (
          <button type="button" className="ac-btn ac-btn-ghost" onClick={() => pick.current?.click()} disabled={busy}><i className="fa-solid fa-camera" /> Add a photo or PDF</button>
        )}
        <small>JPG, PNG, WebP or PDF · up to 5 MB · it is read and not stored</small>
      </div>

      {error && <p className="sf-error" role="alert"><i className="fa-solid fa-circle-exclamation" /> {error}</p>}
    </Modal>
  );
};

export default SmartFillModal;

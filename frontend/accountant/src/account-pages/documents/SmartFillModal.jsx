import React, { useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import Modal from "../components/Modal";
import { Context } from "../../context/Context";
import { apiError, authHeaders } from "../../utils/format";
import { isPlanError } from "../../utils/planBus";

const MAX_SECS = 60;
const SAMPLE = `Bill to Sharma Traders
2 x Blue Widget @ 500
Consulting - 5000
GST 18%, due in 15 days`;

/**
 * "Smart fill": paste a WhatsApp message, or add a photo / PDF of a bill, and the server reads the
 * customer, items, GST and payment terms. Nothing is saved — the result is loaded into the editor to review.
 */
const SmartFillModal = ({ open, onClose, onApply }) => {
  const { API_URL, planInfo, openUpgrade } = useContext(Context);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pick = useRef(null);
  const [recording, setRecording] = useState(false);
  const [secs, setSecs] = useState(0);
  const rec = useRef({ recorder: null, stream: null, chunks: [], timer: null });
  const locked = !!planInfo?.enforced && planInfo?.features?.voice === false;   // voice is a Premium feature
  const canRecord = typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";

  const stopStream = () => {
    clearInterval(rec.current.timer);
    rec.current.stream?.getTracks().forEach((t) => t.stop());
    rec.current.stream = null;
  };
  useEffect(() => { if (open) { setError(""); setBusy(false); } else { discard(); } }, [open]);
  useEffect(() => () => discard(), []);

  const discard = () => {
    const r = rec.current;
    if (r.recorder && r.recorder.state !== "inactive") { r.recorder.onstop = null; try { r.recorder.stop(); } catch { /* already stopped */ } }
    r.recorder = null; r.chunks = []; stopStream(); setRecording(false); setSecs(0);
  };

  const startRecording = async () => {
    if (locked) return openUpgrade?.({ message: "Creating an invoice by speaking is available on the Premium plan.", upgradeTo: "premium" });
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      rec.current = { recorder, stream, chunks: [], timer: null };
      recorder.ondataavailable = (e) => { if (e.data?.size) rec.current.chunks.push(e.data); };
      recorder.onstop = () => {
        const type = recorder.mimeType || "audio/webm";
        const blob = new Blob(rec.current.chunks, { type });
        stopStream(); setRecording(false);
        if (blob.size < 1500) return setError("We didn't hear anything. Try again.");
        const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
        setFile(new File([blob], `voice.${ext}`, { type }));
      };
      recorder.start();
      setFile(null); setSecs(0); setRecording(true);
      rec.current.timer = setInterval(() => setSecs((n) => { if (n + 1 >= MAX_SECS) recorder.state === "recording" && recorder.stop(); return n + 1; }), 1000);
    } catch {
      setError("We couldn't use the microphone. Allow microphone access in your browser and try again.");
    }
  };
  const stopRecording = () => { const r = rec.current.recorder; if (r && r.state === "recording") r.stop(); };
  const isAudio = !!file && file.type.startsWith("audio/");

  const choose = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!/^(image\/(jpeg|png|webp|gif)|application\/pdf)$/.test(f.type)) return setError("Please choose a photo (JPG, PNG, WebP) or a PDF.");
    if (f.size > 5 * 1024 * 1024) return setError("That file is too large — 5 MB is the limit.");
    setError(""); setFile(f);
  };

  const read = async () => {
    if (!text.trim() && !file) return setError("Paste the message, add a photo or record your voice first.");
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
          <button className="ac-btn ac-btn-primary" onClick={read} disabled={busy || recording || (!text.trim() && !file)}>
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
            <i className={`fa-solid ${isAudio ? "fa-microphone" : file.type === "application/pdf" ? "fa-file-pdf" : "fa-image"}`} />
            <span>{isAudio ? "Voice recording ready" : file.name}</span>
            <button type="button" onClick={() => setFile(null)} aria-label="Remove file" disabled={busy}><i className="fa-solid fa-xmark" /></button>
          </div>
        ) : (
          <button type="button" className="ac-btn ac-btn-ghost" onClick={() => pick.current?.click()} disabled={busy}><i className="fa-solid fa-camera" /> Add a photo or PDF</button>
        )}
        <small>JPG, PNG, WebP or PDF · up to 5 MB · it is read and not stored</small>
      </div>

      {canRecord && (
        <div className="sf-voice">
          {recording ? (
            <button type="button" className="ac-btn sf-rec" onClick={stopRecording}><i className="fa-solid fa-stop" /> Stop · {secs}s</button>
          ) : (
            <button type="button" className="ac-btn ac-btn-ghost" onClick={startRecording} disabled={busy}>
              <i className="fa-solid fa-microphone" /> {isAudio ? "Record again" : "Speak the invoice"} {locked && <em className="sf-pro">Premium</em>}
            </button>
          )}
          <small>{recording ? "Listening… say the customer, items, prices and GST." : `Speak in English or Hindi · up to ${MAX_SECS} seconds · the recording is not stored`}</small>
        </div>
      )}

      {error && <p className="sf-error" role="alert"><i className="fa-solid fa-circle-exclamation" /> {error}</p>}
    </Modal>
  );
};

export default SmartFillModal;

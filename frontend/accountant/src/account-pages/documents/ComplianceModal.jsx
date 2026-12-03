import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import Modal from "../components/Modal";
import { Context } from "../../context/Context";
import { apiError, authHeaders } from "../../utils/format";

const save = (filename, json) => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(json, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
};

/**
 * Prepare the JSON files for the government portals:
 *  - e-invoice (IRP) — to generate the IRN
 *  - e-way bill — bulk upload format
 * Bookwisely does not submit anything itself.
 */
const ComplianceModal = ({ open, onClose, invoice }) => {
  const { API_URL } = useContext(Context);
  const [tab, setTab] = useState("einvoice");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);       // { filename, json, warnings }
  const [t, setT] = useState({ mode: "1", distance: "", vehicleNo: "", transporterId: "", transporterName: "", transDocNo: "", transDocDate: "" });

  useEffect(() => { if (open) { setResult(null); setTab("einvoice"); } }, [open, invoice?._id]);
  useEffect(() => { setResult(null); }, [tab]);

  const run = async () => {
    setBusy(true);
    try {
      const { data } = tab === "einvoice"
        ? await axios.get(`${API_URL}/compliance/einvoice/${invoice._id}`, authHeaders())
        : await axios.post(`${API_URL}/compliance/eway/${invoice._id}`, t, authHeaders());
      setResult(data);
    } catch (err) { toast.error(apiError(err, "Could not prepare the file")); } finally { setBusy(false); }
  };

  const set = (e) => setT({ ...t, [e.target.name]: e.target.value });

  return (
    <Modal open={open} onClose={onClose} title={`Compliance files · ${invoice?.invoiceNumber || ""}`} width={620}>
      <div className="ac-tabs">
        <button className={`ac-tab ${tab === "einvoice" ? "active" : ""}`} onClick={() => setTab("einvoice")}>E-invoice (IRN)</button>
        <button className={`ac-tab ${tab === "eway" ? "active" : ""}`} onClick={() => setTab("eway")}>E-way bill</button>
      </div>

      <p className="cm-note">
        {tab === "einvoice"
          ? "Creates the JSON that the e-invoice portal (IRP) accepts to issue an IRN for this B2B invoice. Upload it on the portal — Bookwisely does not submit anything for you."
          : "Creates the bulk-upload JSON for the e-way bill portal. Fill in the transport details first. Upload it on the portal to get the e-way bill number."}
      </p>

      {tab === "eway" && (
        <div className="ac-form-grid">
          <div className="ac-field"><label htmlFor="cm-mode">Mode of transport</label>
            <select id="cm-mode" name="mode" className="ac-select" value={t.mode} onChange={set}>
              <option value="1">Road</option><option value="2">Rail</option><option value="3">Air</option><option value="4">Ship</option>
            </select></div>
          <div className="ac-field"><label htmlFor="cm-dist">Distance (km) *</label><input id="cm-dist" name="distance" type="number" min="1" className="ac-input" value={t.distance} onChange={set} /></div>
          <div className="ac-field"><label htmlFor="cm-veh">Vehicle number</label><input id="cm-veh" name="vehicleNo" className="ac-input" placeholder="GJ01AB1234" value={t.vehicleNo} onChange={set} /></div>
          <div className="ac-field"><label htmlFor="cm-tid">Transporter ID (GSTIN)</label><input id="cm-tid" name="transporterId" className="ac-input" maxLength={15} value={t.transporterId} onChange={set} /></div>
          <div className="ac-field"><label htmlFor="cm-tn">Transporter name</label><input id="cm-tn" name="transporterName" className="ac-input" value={t.transporterName} onChange={set} /></div>
          <div className="ac-field"><label htmlFor="cm-doc">Transport doc no. (LR / RR)</label><input id="cm-doc" name="transDocNo" className="ac-input" value={t.transDocNo} onChange={set} /></div>
        </div>
      )}

      <button className="ac-btn ac-btn-primary" onClick={run} disabled={busy}>
        <i className="fa-solid fa-file-code" /> {busy ? "Preparing…" : "Prepare file"}
      </button>

      {result && (
        <div className="cm-result">
          {result.warnings.length > 0 ? (
            <div className="cm-warn">
              <b><i className="fa-solid fa-triangle-exclamation" /> Check before uploading</b>
              <ul>{result.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </div>
          ) : (
            <div className="cm-ok"><i className="fa-solid fa-circle-check" /> All required details are present.</div>
          )}
          <div className="cm-actions">
            <button className="ac-btn ac-btn-primary" onClick={() => save(result.filename, result.json)}><i className="fa-solid fa-download" /> Download {result.filename}</button>
            <button className="ac-btn ac-btn-ghost" onClick={() => { navigator.clipboard.writeText(JSON.stringify(result.json, null, 2)).then(() => toast.success("JSON copied")); }}><i className="fa-regular fa-copy" /> Copy</button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default ComplianceModal;

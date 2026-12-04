import React, { useContext, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import Modal from "../components/Modal";
import { Context } from "../../context/Context";
import { apiError, authHeaders } from "../../utils/format";

const KEY = "bw_getting_started_hidden";

// typical things each kind of business sells, with the usual unit, HSN/SAC and GST rate. Prices are placeholders to edit.
const PRESETS = {
  "Shop / retail": [
    { name: "General item", unit: "PCS", hsnCode: "9999", gstRate: 18, price: 100 },
    { name: "Packaged food", unit: "PCS", hsnCode: "2106", gstRate: 12, price: 50 },
    { name: "Stationery", unit: "PCS", hsnCode: "4820", gstRate: 12, price: 40 },
    { name: "Clothing", unit: "PCS", hsnCode: "6109", gstRate: 5, price: 500 },
    { name: "Electronics accessory", unit: "PCS", hsnCode: "8517", gstRate: 18, price: 400 },
  ],
  "Services / freelancer": [
    { name: "Consulting (per hour)", unit: "HRS", hsnCode: "998311", gstRate: 18, price: 1500 },
    { name: "Design work", unit: "NOS", hsnCode: "998391", gstRate: 18, price: 5000 },
    { name: "Software development", unit: "HRS", hsnCode: "998314", gstRate: 18, price: 2000 },
    { name: "Monthly retainer", unit: "NOS", hsnCode: "998399", gstRate: 18, price: 25000 },
    { name: "Training session", unit: "NOS", hsnCode: "999293", gstRate: 18, price: 3000 },
  ],
  "Restaurant / cafe": [
    { name: "Meal", unit: "NOS", hsnCode: "996331", gstRate: 5, price: 250 },
    { name: "Beverage", unit: "NOS", hsnCode: "996331", gstRate: 5, price: 80 },
    { name: "Catering (per plate)", unit: "NOS", hsnCode: "996334", gstRate: 5, price: 350 },
    { name: "Packed snacks", unit: "PCS", hsnCode: "2106", gstRate: 12, price: 60 },
  ],
  "Wholesale / trading": [
    { name: "Goods (per unit)", unit: "PCS", hsnCode: "9999", gstRate: 18, price: 250 },
    { name: "Goods (per kg)", unit: "KGS", hsnCode: "9999", gstRate: 5, price: 120 },
    { name: "Goods (per box)", unit: "BOX", hsnCode: "9999", gstRate: 12, price: 1200 },
    { name: "Transport / freight", unit: "NOS", hsnCode: "996511", gstRate: 5, price: 2000 },
  ],
  "Repairs / workshop": [
    { name: "Labour charges", unit: "HRS", hsnCode: "998719", gstRate: 18, price: 500 },
    { name: "Spare part", unit: "PCS", hsnCode: "8708", gstRate: 28, price: 800 },
    { name: "Annual maintenance", unit: "NOS", hsnCode: "998719", gstRate: 18, price: 12000 },
    { name: "Service visit", unit: "NOS", hsnCode: "998719", gstRate: 18, price: 700 },
  ],
  "Education / coaching": [
    { name: "Course fee", unit: "NOS", hsnCode: "999293", gstRate: 18, price: 10000 },
    { name: "Monthly tuition", unit: "NOS", hsnCode: "999293", gstRate: 18, price: 2500 },
    { name: "Workshop", unit: "NOS", hsnCode: "999293", gstRate: 18, price: 1500 },
    { name: "Study material", unit: "PCS", hsnCode: "4901", gstRate: 0, price: 400 },
  ],
};

/** A short checklist that shows a new owner exactly what to do next. It disappears once everything is done. */
const GettingStarted = () => {
  const { API_URL, companyList, UserCustomerData, items, invoices, loadAllData } = useContext(Context);
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } });
  const [starter, setStarter] = useState(false);

  const company = companyList?.[0];
  const steps = useMemo(() => [
    { key: "company", label: "Set up your company", hint: "Name, GSTIN and address appear on every invoice.", done: !!company, to: "/503/company", cta: "Set up" },
    { key: "pay", label: "Add how customers pay you", hint: "A UPI ID or bank details, shown with a QR code on invoices.", done: !!(company?.upiId || company?.bankAccountNumber), to: "/503/company", cta: "Add", needs: !company },
    { key: "customer", label: "Add your first customer", hint: "Type one in, import a CSV, or pick from your phone contacts.", done: UserCustomerData.length > 0, to: "/503/customer", cta: "Add" },
    { key: "items", label: "Add what you sell", hint: "Pick your business type and we add typical items for you.", done: items.length > 0, action: () => setStarter(true), cta: "Add items" },
    { key: "invoice", label: "Send your first invoice", hint: "Takes about a minute, and you can even speak it.", done: invoices.length > 0, to: "/503/invoice/create", cta: "Create" },
    { key: "remind", label: "Turn on payment reminders", hint: "Customers get a polite nudge before and after the due date.", done: !!company?.remindersEnabled, to: "/503/company", cta: "Turn on", needs: !company },
  ], [company, UserCustomerData.length, items.length, invoices.length]);

  const doneCount = steps.filter((s) => s.done).length;
  if (hidden || doneCount === steps.length) return null;
  const next = steps.find((s) => !s.done && !s.needs);

  const dismiss = () => { try { localStorage.setItem(KEY, "1"); } catch { /* private mode: it just shows again next time */ } setHidden(true); };

  return (
    <section className="ac-card gs">
      <div className="gs-head">
        <div>
          <h2>Get started with Bookwisely</h2>
          <p>{doneCount} of {steps.length} done. Each step takes under a minute.</p>
        </div>
        <button type="button" className="gs-x" onClick={dismiss} aria-label="Hide this checklist" title="Hide"><i className="fa-solid fa-xmark" /></button>
      </div>
      <div className="gs-bar" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={doneCount}><i style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>

      <ul className="gs-list">
        {steps.map((s) => (
          <li key={s.key} className={`${s.done ? "done" : ""}${next?.key === s.key ? " next" : ""}`}>
            <span className="gs-tick">{s.done ? <i className="fa-solid fa-check" /> : null}</span>
            <div><b>{s.label}</b><small>{s.hint}</small></div>
            {!s.done && !s.needs && (s.to
              ? <Link className={`ac-btn ac-btn-sm ${next?.key === s.key ? "ac-btn-primary" : "ac-btn-ghost"}`} to={s.to}>{s.cta}</Link>
              : <button type="button" className={`ac-btn ac-btn-sm ${next?.key === s.key ? "ac-btn-primary" : "ac-btn-ghost"}`} onClick={s.action}>{s.cta}</button>)}
          </li>
        ))}
      </ul>

      <StarterItems open={starter} onClose={() => setStarter(false)} API_URL={API_URL} onDone={loadAllData} />
    </section>
  );
};

const StarterItems = ({ open, onClose, API_URL, onDone }) => {
  const [type, setType] = useState("");
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);

  const choose = (t) => { setType(t); setRows(PRESETS[t].map((r) => ({ ...r, on: true, price: String(r.price) }))); };
  const patch = (i, p) => setRows((rs) => rs.map((r, k) => (k === i ? { ...r, ...p } : r)));
  const picked = rows.filter((r) => r.on && r.name.trim());
  const close = () => { if (!busy) { setType(""); setRows([]); onClose(); } };

  const add = async () => {
    setBusy(true);
    try {
      for (const r of picked) {
        await axios.post(`${API_URL}/items/create/item`, { name: r.name.trim(), unit: r.unit, hsnCode: r.hsnCode, gstRate: Number(r.gstRate), price: Number(r.price) || 0 }, authHeaders());
      }
      toast.success(`${picked.length} item${picked.length === 1 ? "" : "s"} added. Edit prices any time on the Items page.`);
      await onDone?.();
      close();
    } catch (err) { toast.error(apiError(err, "Could not add the items")); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={close} title="Add typical items" width={600}
      footer={type ? (
        <>
          <button className="ac-btn ac-btn-ghost" onClick={() => { setType(""); setRows([]); }} disabled={busy}>Back</button>
          <button className="ac-btn ac-btn-primary" onClick={add} disabled={busy || picked.length === 0}>{busy ? "Adding…" : `Add ${picked.length} item${picked.length === 1 ? "" : "s"}`}</button>
        </>
      ) : null}>
      {!type ? (
        <>
          <p className="gs-lead">What kind of business do you run? We'll add the items people in your line usually sell. You can change everything afterwards.</p>
          <div className="gs-types">{Object.keys(PRESETS).map((t) => <button key={t} type="button" onClick={() => choose(t)}>{t}</button>)}</div>
        </>
      ) : (
        <>
          <p className="gs-lead"><b>{type}</b>: untick what you don't need and set your prices (before GST).</p>
          <div className="gs-rows">
            {rows.map((r, i) => (
              <div key={i} className={`gs-row${r.on ? "" : " off"}`}>
                <input type="checkbox" checked={r.on} onChange={(e) => patch(i, { on: e.target.checked })} aria-label={`Add ${r.name}`} />
                <input className="ac-input" value={r.name} onChange={(e) => patch(i, { name: e.target.value })} aria-label="Item name" />
                <input className="ac-input gs-price" type="number" min="0" value={r.price} onChange={(e) => patch(i, { price: e.target.value })} aria-label="Price" />
                <small>{r.gstRate}% GST</small>
              </div>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
};

export default GettingStarted;

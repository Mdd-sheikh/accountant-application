import React, { useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "../documents/documents.css";
import { Context } from "../../context/Context";
import LineItemsEditor, { blankLine } from "../documents/LineItemsEditor";
import { PAY_METHODS } from "../documents/docConfig";
import { isInterState } from "../../utils/states";
import { addDaysISO, apiError, authHeaders, formatINR, todayISO } from "../../utils/format";

const num = (v) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : 0);
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Record a bill received from a supplier. */
const PurchaseEditor = () => {
  const navigate = useNavigate();
  const { API_URL, items: catalogue, companyList, loadAllData } = useContext(Context);
  const buyerGst = companyList[0]?.companyGST || "";

  const [number, setNumber] = useState("");
  const [known, setKnown] = useState([]);                // suppliers used before
  const [supplier, setSupplier] = useState({ name: "", gst: "", phone: "", email: "", address: "" });
  const [billNumber, setBillNumber] = useState("");
  const [date, setDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState(addDaysISO(30));
  const [lines, setLines] = useState([blankLine()]);
  const [additional, setAdditional] = useState("");
  const [notes, setNotes] = useState("");
  const [addToStock, setAddToStock] = useState(true);
  const [createMissing, setCreateMissing] = useState(false);
  const [paid, setPaid] = useState("");
  const [method, setMethod] = useState("Cash");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    axios.get(`${API_URL}/purchases/number`, authHeaders()).then((r) => setNumber(r.data.purchaseNumber)).catch(() => {});
    axios.get(`${API_URL}/purchases/list`, authHeaders()).then((r) => {
      const map = new Map();
      (r.data.purchases || []).forEach((p) => p.supplier?.name && !map.has(p.supplier.name.toLowerCase()) && map.set(p.supplier.name.toLowerCase(), p.supplier));
      setKnown([...map.values()]);
    }).catch(() => {});
  }, [API_URL]);

  const setS = (e) => setSupplier({ ...supplier, [e.target.name]: e.target.value });

  // choosing a supplier we have bought from before fills in the rest
  const onName = (e) => {
    const value = e.target.value;
    const hit = known.find((k) => k.name.toLowerCase() === value.toLowerCase());
    setSupplier(hit ? { name: hit.name, gst: hit.gst || "", phone: hit.phone || "", email: hit.email || "", address: hit.address || "" } : { ...supplier, name: value });
  };

  const calc = useMemo(() => {
    const rows = lines.map((l) => {
      const taxable = Math.max(0, num(l.quantity) * num(l.price) - num(l.discount));
      const tax = (taxable * num(l.gstRate)) / 100;
      return { taxable: r2(taxable), tax: r2(tax), total: r2(taxable + tax) };
    });
    const subTotal = r2(rows.reduce((s, r) => s + r.taxable, 0));
    const tax = r2(rows.reduce((s, r) => s + r.tax, 0));
    const extra = Math.max(0, num(additional));
    // supplier state vs our state decides IGST or CGST+SGST
    const inter = isInterState(supplier.gst, `${String(buyerGst).slice(0, 2)} - buyer`);
    return { rows, subTotal, tax, extra, inter, total: r2(subTotal + tax + extra) };
  }, [lines, additional, supplier.gst, buyerGst]);

  const save = async () => {
    const e = {};
    if (!supplier.name.trim()) e.supplier = "Enter the supplier's name";
    if (supplier.gst && !GSTIN_RE.test(supplier.gst.trim().toUpperCase())) e.gst = "Invalid GSTIN format";
    const filled = lines.filter((l) => l.name.trim());
    if (!filled.length) e.lines = "Add at least one item";
    else if (filled.some((l) => num(l.quantity) <= 0)) e.lines = "Every item needs a quantity above zero";
    if (num(paid) > calc.total + 0.001) e.paid = "Cannot be more than the bill total";
    setErrors(e);
    if (Object.keys(e).length) return toast.error(Object.values(e)[0]);

    setSaving(true);
    try {
      const { data } = await axios.post(`${API_URL}/purchases/create`, {
        supplier: { ...supplier, gst: supplier.gst.trim().toUpperCase() },
        billNumber, date, dueDate: dueDate || undefined, notes, buyerGst,
        additionalCharges: calc.extra,
        items: filled.map((l) => ({ name: l.name.trim(), hsnCode: l.hsnCode, quantity: num(l.quantity), price: num(l.price), discount: num(l.discount), gstRate: num(l.gstRate) })),
        addToStock, createMissingItems: createMissing, amountPaid: num(paid), paymentMethod: method,
      }, authHeaders());
      toast.success(`Purchase ${data.purchase.purchaseNumber} recorded`);
      (data.stockWarnings || []).forEach((w) => toast.warn(w));
      await loadAllData();
      navigate("/503/purchases");
    } catch (err) {
      toast.error(apiError(err, "Could not save the purchase"));
    } finally { setSaving(false); }
  };

  const err = (k) => errors[k] && <small className="ac-error">{errors[k]}</small>;

  return (
    <div className="de">
      <div className="ac-page-head">
        <div>
          <h1>New purchase</h1>
          <p>{number ? `Purchase no. ${number}` : "Record a bill from a supplier."}</p>
        </div>
        <div className="ac-actions"><Link to="/503/purchases" className="ac-btn ac-btn-ghost">Cancel</Link></div>
      </div>

      <div className="de-layout">
        <div className="de-main">
          <section className="ac-card">
            <div className="ac-card-head"><h2>Supplier</h2></div>
            <div className="ac-form-grid">
              <div className="ac-field span-2">
                <label htmlFor="pu-name">Supplier name *</label>
                <input id="pu-name" name="name" className="ac-input" value={supplier.name} onChange={onName} list="pu-known" placeholder="Start typing — past suppliers appear" autoFocus />
                <datalist id="pu-known">{known.map((k) => <option key={k.name} value={k.name} />)}</datalist>
                {err("supplier")}
              </div>
              <div className="ac-field">
                <label htmlFor="pu-gst">Supplier GSTIN</label>
                <input id="pu-gst" name="gst" className="ac-input" maxLength={15} style={{ textTransform: "uppercase" }} value={supplier.gst} onChange={setS} />
                {err("gst")}
                <small className="de-hint">{calc.inter ? "Different state → IGST." : "Same state → CGST + SGST."}</small>
              </div>
              <div className="ac-field"><label htmlFor="pu-phone">Phone</label><input id="pu-phone" name="phone" className="ac-input" inputMode="tel" value={supplier.phone} onChange={setS} /></div>
              <div className="ac-field"><label htmlFor="pu-email">Email</label><input id="pu-email" name="email" type="email" className="ac-input" value={supplier.email} onChange={setS} /></div>
              <div className="ac-field"><label htmlFor="pu-addr">Address</label><input id="pu-addr" name="address" className="ac-input" value={supplier.address} onChange={setS} /></div>
            </div>
          </section>

          <section className="ac-card">
            <div className="ac-card-head"><h2>Bill details</h2></div>
            <div className="ac-form-grid">
              <div className="ac-field"><label htmlFor="pu-bill">Supplier's bill number</label><input id="pu-bill" className="ac-input" maxLength={60} value={billNumber} onChange={(e) => setBillNumber(e.target.value)} /></div>
              <div className="ac-field"><label htmlFor="pu-date">Bill date</label><input id="pu-date" type="date" className="ac-input" value={date} onChange={(e) => setDate(e.target.value)} /></div>
              <div className="ac-field"><label htmlFor="pu-due">Pay by</label><input id="pu-due" type="date" className="ac-input" value={dueDate} min={date} onChange={(e) => setDueDate(e.target.value)} /></div>
            </div>
          </section>

          <section className="ac-card">
            <LineItemsEditor lines={lines} setLines={setLines} catalogue={catalogue} rows={calc.rows} error={errors.lines} listId="pu-catalogue" />
          </section>

          <section className="ac-card">
            <div className="ac-card-head"><h2>Stock &amp; notes</h2></div>
            <label className="de-check">
              <input type="checkbox" checked={addToStock} onChange={(e) => setAddToStock(e.target.checked)} />
              Add these goods to my stock (items that track a stock quantity)
            </label>
            {addToStock && (
              <label className="de-check" style={{ marginTop: 10 }}>
                <input type="checkbox" checked={createMissing} onChange={(e) => setCreateMissing(e.target.checked)} />
                Create items I don't have yet, with this stock
              </label>
            )}
            <div className="ac-field" style={{ marginTop: 14 }}>
              <label htmlFor="pu-notes">Note</label>
              <textarea id="pu-notes" className="ac-textarea" rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </section>
        </div>

        <aside className="de-side">
          <div className="ac-card de-summary">
            <div className="ac-card-head"><h2>Summary</h2></div>
            <dl>
              <div><dt>Taxable value</dt><dd>{formatINR(calc.subTotal)}</dd></div>
              {calc.inter
                ? <div><dt>IGST (input)</dt><dd>{formatINR(calc.tax)}</dd></div>
                : <><div><dt>CGST (input)</dt><dd>{formatINR(calc.tax / 2)}</dd></div><div><dt>SGST (input)</dt><dd>{formatINR(calc.tax / 2)}</dd></div></>}
              <div className="de-extra"><dt>Other charges</dt><dd><input className="ac-input" type="number" min="0" step="0.01" placeholder="0.00" value={additional} onChange={(e) => setAdditional(e.target.value)} aria-label="Other charges" /></dd></div>
              <div className="de-total"><dt>Total</dt><dd>{formatINR(calc.total)}</dd></div>
            </dl>

            <div className="de-pay">
              <div className="ac-field">
                <label htmlFor="pu-paid">Paid now (₹)</label>
                <input id="pu-paid" className="ac-input" type="number" min="0" step="0.01" placeholder="0.00" value={paid} onChange={(e) => setPaid(e.target.value)} />
                {err("paid")}
              </div>
              <div className="ac-field">
                <label htmlFor="pu-method">Paid via</label>
                <select id="pu-method" className="ac-select" value={method} onChange={(e) => setMethod(e.target.value)}>{PAY_METHODS.map((m) => <option key={m}>{m}</option>)}</select>
              </div>
              {num(paid) > 0 && <p className="de-balance">Still to pay: <b>{formatINR(Math.max(0, calc.total - num(paid)))}</b></p>}
            </div>

            <div className="de-actions">
              <button className="ac-btn ac-btn-primary" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save purchase"}</button>
            </div>
          </div>
        </aside>
      </div>

      <div className="de-bar">
        <div><small>Total</small><b>{formatINR(calc.total)}</b></div>
        <button className="ac-btn ac-btn-primary" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
      </div>
    </div>
  );
};

export default PurchaseEditor;

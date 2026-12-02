import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import "./Expenses.css";
import { Context } from "../../context/Context";
import Modal from "../components/Modal";
import { isPlanError } from "../../utils/planBus";
import { Lock } from "../components/FeatureGate";
import useFeature from "../../utils/useFeature";
import { GST_SLABS, PAY_METHODS } from "../documents/docConfig";
import { apiError, authHeaders, compactINR, downloadCSV, formatDate, formatINR, todayISO, formatINRWhole } from "../../utils/format";

const CATEGORIES = [
  "Rent", "Salary", "Utilities", "Travel", "Office supplies", "Marketing",
  "Raw material", "Professional fees", "Repairs", "Insurance", "Taxes & fees", "Other",
];

// phone photos are huge; shrink them first so the upload is fast and under the server's size limit
const shrinkImage = async (file) => {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], "bill.jpg", { type: "image/jpeg" }) : file;
  } catch { return file; }
};

const EMPTY = { date: todayISO(), category: "Other", vendor: "", description: "", billNumber: "", amount: "", gstRate: "0", paymentMode: "Cash" };

const monthKey = (d) => String(d).slice(0, 7);

const Expenses = () => {
  const { API_URL } = useContext(Context);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [month, setMonth] = useState("all");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");

  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);   // null | "new" | id
  const [deleting, setDeleting] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const { data } = await axios.get(`${API_URL}/expenses/get`, authHeaders());
      setExpenses(data.expenses || []);
    } catch (err) {
      setError(apiError(err, "Could not load expenses"));
    } finally { setLoading(false); }
  }, [API_URL]);
  useEffect(() => { load(); }, [load]);

  const months = useMemo(() => [...new Set(expenses.map((e) => monthKey(e.date)))].sort().reverse(), [expenses]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (month !== "all" && monthKey(e.date) !== month) return false;
      if (category !== "all" && e.category !== category) return false;
      if (!q) return true;
      return [e.vendor, e.description, e.billNumber, e.category].some((v) => (v || "").toLowerCase().includes(q));
    });
  }, [expenses, month, category, search]);

  const totals = useMemo(() => ({
    total: shown.reduce((s, e) => s + (e.totalAmount || 0), 0),
    gst: shown.reduce((s, e) => s + (e.gstAmount || 0), 0),
    byCategory: Object.entries(shown.reduce((m, e) => ({ ...m, [e.category]: (m[e.category] || 0) + (e.totalAmount || 0) }), {})).sort((a, b) => b[1] - a[1]),
  }), [shown]);

  const preview = useMemo(() => {
    const a = Number(form.amount) || 0;
    const g = (a * (Number(form.gstRate) || 0)) / 100;
    return { gst: g, total: a + g };
  }, [form.amount, form.gstRate]);

  // ---- photo of a bill -> filled-in form ----
  const scanRef = useRef(null);
  const scanLock = useFeature("scan");
  const [scanning, setScanning] = useState(false);
  const scanBill = async (picked) => {
    if (!picked) return;
    if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(picked.type)) return toast.error("Choose a photo (JPG, PNG, WebP) or a PDF of the bill");
    setScanning(true);
    try {
      const file = await shrinkImage(picked);
      if (file.size > 5 * 1024 * 1024) return toast.error("That file is over 5 MB. Try a photo instead of a PDF scan.");
      const body = new FormData();
      body.append("file", file);
      const { data } = await axios.post(`${API_URL}/smart/scan-expense`, body, authHeaders());
      const x = data.expense;
      setForm({
        ...EMPTY, date: x.date || todayISO(), category: x.category || "Other", vendor: x.vendor || "", description: x.description || "",
        billNumber: x.billNumber || "", amount: String(x.amount), gstRate: String(x.gstRate ?? 0), paymentMode: x.paymentMode || "Cash",
      });
      setErrors({}); setEditingId("new");
      toast.success("Bill read. Check the details and save.");
    } catch (err) {
      if (!isPlanError(err)) toast.error(apiError(err, "Could not read that bill"));
    } finally { setScanning(false); }
  };

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const openNew = () => { setForm({ ...EMPTY, date: todayISO() }); setErrors({}); setEditingId("new"); };
  const openEdit = (e) => {
    setForm({ date: e.date.slice(0, 10), category: e.category, vendor: e.vendor || "", description: e.description || "", billNumber: e.billNumber || "", amount: String(e.amount), gstRate: String(e.gstRate || 0), paymentMode: e.paymentMode || "Cash" });
    setErrors({}); setEditingId(e._id);
  };

  const save = async () => {
    const e = {};
    if (!(Number(form.amount) > 0)) e.amount = "Enter an amount above zero";
    if (!form.date) e.date = "Pick a date";
    setErrors(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    try {
      const body = { ...form, amount: Number(form.amount), gstRate: Number(form.gstRate) };
      if (editingId === "new") await axios.post(`${API_URL}/expenses/create`, body, authHeaders());
      else await axios.put(`${API_URL}/expenses/update/${editingId}`, body, authHeaders());
      toast.success(editingId === "new" ? "Expense added" : "Expense updated");
      setEditingId(null);
      load();
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(false); }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await axios.delete(`${API_URL}/expenses/delete/${deleting._id}`, authHeaders());
      toast.success("Expense deleted");
      setDeleting(null);
      load();
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(false); }
  };

  const exportCSV = () => {
    if (!shown.length) return toast.info("Nothing to export");
    downloadCSV(`expenses-${todayISO()}.csv`, [
      ["Date", "Category", "Vendor", "Description", "Bill no.", "Amount", "GST rate %", "GST", "Total", "Paid via"],
      ...shown.map((e) => [formatDate(e.date), e.category, e.vendor, e.description, e.billNumber, e.amount, e.gstRate, e.gstAmount, e.totalAmount, e.paymentMode]),
    ]);
  };

  const errMsg = (k) => errors[k] && <small className="ac-error">{errors[k]}</small>;

  return (
    <div className="ex">
      <div className="ac-page-head">
        <div>
          <h1>Expenses</h1>
          <p>Record what you spend so profit and GST input credit are always up to date.</p>
        </div>
        <div className="ac-actions">
          <input ref={scanRef} type="file" accept="image/*,application/pdf" capture="environment" hidden
            onChange={(e) => { scanBill(e.target.files?.[0]); e.target.value = ""; }} />
          <button className="ac-btn ac-btn-ghost" onClick={() => (scanLock.locked ? scanLock.unlock() : scanRef.current?.click())} disabled={scanning} title="Take a photo of a bill and the form fills itself">
            <i className={`fa-solid ${scanning ? "fa-spinner fa-spin" : "fa-camera"}`} /> {scanning ? "Reading bill…" : "Scan a bill"}<Lock feature="scan" />
          </button>
          <button className="ac-btn ac-btn-ghost" onClick={exportCSV}><i className="fa-solid fa-file-csv" /> Export</button>
          <button className="ac-btn ac-btn-primary" onClick={openNew}><i className="fa-solid fa-plus" /> Add expense</button>
        </div>
      </div>

      <div className="ex-stats">
        <div className="ac-card"><span>Total spent</span><b>{formatINRWhole(totals.total)}</b></div>
        <div className="ac-card"><span>Input GST paid</span><b>{formatINRWhole(totals.gst)}</b></div>
        <div className="ac-card"><span>Entries</span><b>{shown.length}</b></div>
      </div>

      {totals.byCategory.length > 0 && (
        <div className="ac-card ex-cats">
          <div className="ac-card-head"><h2>By category</h2></div>
          <ul>
            {totals.byCategory.slice(0, 6).map(([name, value]) => (
              <li key={name}>
                <div><b>{name}</b><span>{compactINR(value)}</span></div>
                <div className="ex-bar"><i style={{ width: `${(value / totals.byCategory[0][1]) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="ac-card ex-panel">
        <div className="ex-filters">
          <div className="ac-search">
            <i className="fa-solid fa-magnifying-glass" />
            <input className="ac-input" placeholder="Search vendor, bill no. or note" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="ac-select" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month">
            <option value="all">All months</option>
            {months.map((m) => <option key={m} value={m}>{new Date(m + "-01").toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</option>)}
          </select>
          <select className="ac-select" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>

        {loading ? <div className="ac-skel" style={{ height: 200 }} /> : error ? (
          <div className="ac-empty">
            <i className="fa-solid fa-triangle-exclamation" /><strong>Couldn't load expenses</strong><p>{error}</p>
            <button className="ac-btn ac-btn-primary" style={{ marginTop: 12 }} onClick={load}>Try again</button>
          </div>
        ) : (
          <div className="ac-table-wrap">
            <table className="ac-table stack">
              <thead><tr><th>Date</th><th>Category</th><th>Vendor</th><th className="num">Amount</th><th className="num">GST</th><th className="num">Total</th><th /></tr></thead>
              <tbody>
                {shown.length === 0 ? (
                  <tr><td colSpan="7"><div className="ac-empty"><i className="fa-solid fa-receipt" /><strong>{expenses.length ? "No expenses match" : "No expenses yet"}</strong><p>{expenses.length ? "Try different filters." : "Add your first expense to track profit accurately."}</p></div></td></tr>
                ) : shown.map((e) => (
                  <tr key={e._id}>
                    <td data-label="Date">{formatDate(e.date)}</td>
                    <td data-label="Category"><span className="ac-badge ac-badge-blue">{e.category}</span></td>
                    <td data-label="Vendor" className="strong">{e.vendor || "—"}{(e.description || e.billNumber) && <span className="sub">{[e.description, e.billNumber && `Bill ${e.billNumber}`].filter(Boolean).join(" · ")}</span>}</td>
                    <td data-label="Amount" className="num">{formatINR(e.amount)}</td>
                    <td data-label="GST" className="num">{e.gstRate ? `${formatINR(e.gstAmount)} (${e.gstRate}%)` : "—"}</td>
                    <td data-label="Total" className="num strong">{formatINR(e.totalAmount)}</td>
                    <td className="act">
                      <div className="ac-row-actions">
                        <button className="ac-icon-btn" title="Edit" onClick={() => openEdit(e)}><i className="fa-solid fa-pen" /></button>
                        <button className="ac-icon-btn danger" title="Delete" onClick={() => setDeleting(e)}><i className="fa-solid fa-trash" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={editingId !== null}
        onClose={() => !busy && setEditingId(null)}
        title={editingId === "new" ? "Add expense" : "Edit expense"}
        width={600}
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setEditingId(null)} disabled={busy}>Cancel</button><button className="ac-btn ac-btn-primary" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save expense"}</button></>}
      >
        <div className="ac-form-grid">
          <div className="ac-field"><label htmlFor="ex-date">Date *</label><input id="ex-date" name="date" type="date" className="ac-input" value={form.date} max={todayISO()} onChange={set} />{errMsg("date")}</div>
          <div className="ac-field"><label htmlFor="ex-cat">Category</label><select id="ex-cat" name="category" className="ac-select" value={form.category} onChange={set}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div className="ac-field span-2"><label htmlFor="ex-vendor">Vendor / paid to</label><input id="ex-vendor" name="vendor" className="ac-input" maxLength={120} value={form.vendor} onChange={set} /></div>
          <div className="ac-field"><label htmlFor="ex-amt">Amount before GST (₹) *</label><input id="ex-amt" name="amount" type="number" min="0" step="0.01" className="ac-input" value={form.amount} onChange={set} autoFocus />{errMsg("amount")}</div>
          <div className="ac-field"><label htmlFor="ex-gst">GST rate</label><select id="ex-gst" name="gstRate" className="ac-select" value={form.gstRate} onChange={set}>{GST_SLABS.map((r) => <option key={r} value={r}>{r}%</option>)}</select></div>
          <div className="ex-preview span-2">GST {formatINR(preview.gst)} · <b>Total {formatINR(preview.total)}</b></div>
          <div className="ac-field"><label htmlFor="ex-bill">Bill number</label><input id="ex-bill" name="billNumber" className="ac-input" maxLength={60} value={form.billNumber} onChange={set} /></div>
          <div className="ac-field"><label htmlFor="ex-mode">Paid via</label><select id="ex-mode" name="paymentMode" className="ac-select" value={form.paymentMode} onChange={set}>{PAY_METHODS.map((m) => <option key={m}>{m}</option>)}</select></div>
          <div className="ac-field span-2"><label htmlFor="ex-desc">Note</label><input id="ex-desc" name="description" className="ac-input" maxLength={300} value={form.description} onChange={set} /></div>
        </div>
      </Modal>

      <Modal
        open={!!deleting}
        onClose={() => !busy && setDeleting(null)}
        title="Delete this expense?"
        width={440}
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setDeleting(null)} disabled={busy}>Keep it</button><button className="ac-btn ac-btn-danger" onClick={confirmDelete} disabled={busy}>{busy ? "Deleting…" : "Delete"}</button></>}
      >
        <p className="inv-hint">{deleting && <>The {formatINR(deleting.totalAmount)} entry for <b>{deleting.vendor || deleting.category}</b> will be removed and profit figures will update.</>}</p>
      </Modal>
    </div>
  );
};

export default Expenses;

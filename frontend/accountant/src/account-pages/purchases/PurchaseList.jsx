import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "../documents/documents.css";
import { Context } from "../../context/Context";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import { PAY_METHODS } from "../documents/docConfig";
import { apiError, authHeaders, downloadCSV, formatDate, formatINR, todayISO, formatINRWhole } from "../../utils/format";

const TABS = ["all", "unpaid", "partial", "overdue", "paid", "cancelled"];
const LABEL = { all: "All", unpaid: "Unpaid", partial: "Partial", overdue: "Overdue", paid: "Paid", cancelled: "Cancelled" };

const PurchaseList = () => {
  const { API_URL, loadAllData } = useContext(Context);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [viewing, setViewing] = useState(null);
  const [paying, setPaying] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ amount: "", method: "Cash", date: todayISO(), note: "" });

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const { data } = await axios.get(`${API_URL}/purchases/list`, authHeaders());
      setList(data.purchases || []);
    } catch (err) { setError(apiError(err, "Could not load purchases")); } finally { setLoading(false); }
  }, [API_URL]);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((p) => {
      if (tab !== "all" && p.displayStatus !== tab) return false;
      return !q || [p.purchaseNumber, p.billNumber, p.supplier?.name, p.supplier?.gst].some((v) => (v || "").toLowerCase().includes(q));
    });
  }, [list, search, tab]);

  const counts = useMemo(() => {
    const c = { all: list.length };
    list.forEach((p) => { c[p.displayStatus] = (c[p.displayStatus] || 0) + 1; });
    return c;
  }, [list]);

  const live = filtered.filter((p) => p.displayStatus !== "cancelled");
  const totals = {
    billed: live.reduce((s, p) => s + (p.totalAmount || 0), 0),
    paid: live.reduce((s, p) => s + (p.paidAmount || 0), 0),
    due: live.reduce((s, p) => s + (p.balance || 0), 0),
  };

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * pageSize, current * pageSize);

  const openPay = (p) => { setForm({ amount: String(p.balance || ""), method: "Cash", date: todayISO(), note: "" }); setPaying(p); };

  const submitPayment = async () => {
    if (!(Number(form.amount) > 0)) return toast.error("Enter a valid amount");
    setBusy(true);
    try {
      await axios.post(`${API_URL}/purchases/payment/${paying._id}`, form, authHeaders());
      toast.success("Payment recorded"); setPaying(null); load();
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(false); }
  };

  const confirmCancel = async () => {
    setBusy(true);
    try {
      await axios.patch(`${API_URL}/purchases/cancel/${cancelling._id}`, {}, authHeaders());
      toast.success("Purchase cancelled"); setCancelling(null); load(); loadAllData();
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(false); }
  };

  const exportCSV = () => downloadCSV(`purchases-${todayISO()}.csv`, [
    ["Purchase no.", "Supplier bill", "Date", "Supplier", "GSTIN", "Taxable", "CGST", "SGST", "IGST", "Total", "Paid", "Balance", "Status"],
    ...filtered.map((p) => [p.purchaseNumber, p.billNumber, formatDate(p.date), p.supplier?.name, p.supplier?.gst, p.subTotal, p.cgst, p.sgst, p.igst, p.totalAmount, p.paidAmount || 0, p.balance, p.displayStatus]),
  ]);

  return (
    <div className="dl">
      <div className="ac-page-head">
        <div>
          <h1>Purchases</h1>
          <p>Bills from your suppliers — what you owe, and the GST input credit you can claim.</p>
        </div>
        <div className="ac-actions">
          <button className="ac-btn ac-btn-ghost" onClick={exportCSV} disabled={!filtered.length}><i className="fa-solid fa-file-csv" /> Export</button>
          <Link to="/503/purchases/create" className="ac-btn ac-btn-primary"><i className="fa-solid fa-plus" /> New purchase</Link>
        </div>
      </div>

      <div className="dl-stats">
        <div className="ac-card"><span>Billed by suppliers</span><b>{formatINRWhole(totals.billed)}</b></div>
        <div className="ac-card"><span>Paid</span><b style={{ color: "var(--ac-green)" }}>{formatINRWhole(totals.paid)}</b></div>
        <div className="ac-card"><span>You still owe</span><b style={{ color: "var(--ac-amber)" }}>{formatINRWhole(totals.due)}</b></div>
      </div>

      <div className="ac-card dl-panel">
        <div className="ac-search"><i className="fa-solid fa-magnifying-glass" /><input className="ac-input" placeholder="Search supplier, bill number or GSTIN" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        <div className="ac-tabs">
          {TABS.map((t) => <button key={t} className={`ac-tab ${tab === t ? "active" : ""}`} onClick={() => { setTab(t); setPage(1); }}>{LABEL[t]}<small>{counts[t] || 0}</small></button>)}
        </div>

        {loading ? <div className="ac-skel" style={{ height: 200 }} /> : error ? (
          <div className="ac-empty"><i className="fa-solid fa-triangle-exclamation" /><strong>Couldn't load purchases</strong><p>{error}</p><button className="ac-btn ac-btn-primary" style={{ marginTop: 12 }} onClick={load}>Try again</button></div>
        ) : (
          <div className="ac-table-wrap">
            <table className="ac-table stack">
              <thead><tr><th>Purchase</th><th>Supplier</th><th>Date</th><th>Pay by</th><th className="num">Amount</th><th className="num">Balance</th><th>Status</th><th /></tr></thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr><td colSpan="8"><div className="ac-empty"><i className="fa-solid fa-cart-shopping" /><strong>{list.length ? "Nothing matches" : "No purchases yet"}</strong><p>{list.length ? "Try different filters." : "Record your first supplier bill to track payables and input GST."}</p>{!list.length && <Link to="/503/purchases/create" className="ac-btn ac-btn-primary" style={{ marginTop: 12 }}>New purchase</Link>}</div></td></tr>
                ) : rows.map((p) => (
                  <tr key={p._id} className={p.displayStatus === "cancelled" ? "is-cancelled" : ""}>
                    <td data-label="Purchase" className="strong">{p.purchaseNumber}{p.billNumber && <span className="sub">Bill {p.billNumber}</span>}</td>
                    <td data-label="Supplier">{p.supplier?.name}{p.supplier?.gst && <span className="sub">{p.supplier.gst}</span>}</td>
                    <td data-label="Date">{formatDate(p.date)}</td>
                    <td data-label="Pay by">{formatDate(p.dueDate)}</td>
                    <td data-label="Amount" className="num strong">{formatINR(p.totalAmount)}</td>
                    <td data-label="Balance" className="num">{formatINR(p.balance)}</td>
                    <td data-label="Status"><StatusBadge status={p.displayStatus} /></td>
                    <td className="act">
                      <div className="ac-row-actions">
                        <button className="ac-icon-btn" title="View" onClick={() => setViewing(p)}><i className="fa-regular fa-eye" /></button>
                        {p.displayStatus !== "cancelled" && p.displayStatus !== "paid" && <button className="ac-icon-btn success" title="Record payment" onClick={() => openPay(p)}><i className="fa-solid fa-indian-rupee-sign" /></button>}
                        {p.displayStatus !== "cancelled" && <button className="ac-icon-btn danger" title="Cancel" onClick={() => setCancelling(p)}><i className="fa-solid fa-ban" /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && filtered.length > pageSize && (
          <div className="ac-pager"><span>Page {current} of {pages}</span>
            <div className="ac-pager-btns">
              <button disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Previous"><i className="fa-solid fa-chevron-left" /></button>
              <button disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="Next"><i className="fa-solid fa-chevron-right" /></button>
            </div>
          </div>
        )}
      </div>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing ? `Purchase ${viewing.purchaseNumber}` : ""} width={680}>
        {viewing && (
          <>
            <dl className="ac-kv">
              <div><dt>Supplier</dt><dd>{viewing.supplier?.name}</dd></div>
              <div><dt>Status</dt><dd><StatusBadge status={viewing.displayStatus} /></dd></div>
              <div><dt>Supplier bill no.</dt><dd>{viewing.billNumber || "—"}</dd></div>
              <div><dt>Bill date</dt><dd>{formatDate(viewing.date)}</dd></div>
              <div><dt>GSTIN</dt><dd>{viewing.supplier?.gst || "—"}</dd></div>
              <div><dt>Pay by</dt><dd>{formatDate(viewing.dueDate)}</dd></div>
            </dl>
            <div className="ac-table-wrap">
              <table className="ac-table" style={{ minWidth: 480 }}>
                <thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Cost</th><th className="num">GST</th><th className="num">Total</th></tr></thead>
                <tbody>{viewing.items.map((it) => (
                  <tr key={it._id}><td className="strong">{it.name}{it.hsnCode && <span className="sub">HSN {it.hsnCode}</span>}</td><td className="num">{it.quantity}</td><td className="num">{formatINR(it.price)}</td><td className="num">{it.gstRate}%</td><td className="num strong">{formatINR(it.total)}</td></tr>
                ))}</tbody>
              </table>
            </div>
            <div className="inv-totals">
              <div><span>Taxable value</span><b>{formatINR(viewing.subTotal)}</b></div>
              {viewing.igst > 0 ? <div><span>IGST (input)</span><b>{formatINR(viewing.igst)}</b></div> : <><div><span>CGST (input)</span><b>{formatINR(viewing.cgst)}</b></div><div><span>SGST (input)</span><b>{formatINR(viewing.sgst)}</b></div></>}
              {viewing.additionalCharges > 0 && <div><span>Other charges</span><b>{formatINR(viewing.additionalCharges)}</b></div>}
              <div className="grand"><span>Total</span><b>{formatINR(viewing.totalAmount)}</b></div>
              <div><span>Paid</span><b>{formatINR(viewing.paidAmount)}</b></div>
              <div><span>Balance</span><b>{formatINR(viewing.balance)}</b></div>
            </div>
            {viewing.payments?.length > 0 && (
              <ul className="inv-payments" style={{ listStyle: "none", padding: 0, display: "grid", gap: 8 }}>
                {viewing.payments.map((p) => <li key={p._id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 12px", background: "rgba(72,94,176,0.05)", borderRadius: 10, fontSize: 13.5 }}><span>{formatDate(p.date)} · {p.method}{p.note ? ` · ${p.note}` : ""}</span><b>{formatINR(p.amount)}</b></li>)}
              </ul>
            )}
          </>
        )}
      </Modal>

      <Modal open={!!paying} onClose={() => !busy && setPaying(null)} title="Record payment made"
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setPaying(null)} disabled={busy}>Cancel</button><button className="ac-btn ac-btn-primary" onClick={submitPayment} disabled={busy}>{busy ? "Saving…" : "Save payment"}</button></>}>
        {paying && (
          <>
            <p className="inv-hint"><b>{paying.purchaseNumber}</b> · {paying.supplier?.name} · balance <b>{formatINR(paying.balance)}</b></p>
            <div className="ac-field"><label htmlFor="pp-amt">Amount paid (₹)</label><input id="pp-amt" type="number" min="0" step="0.01" className="ac-input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} autoFocus /></div>
            <div className="ac-form-grid">
              <div className="ac-field"><label htmlFor="pp-m">Method</label><select id="pp-m" className="ac-select" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>{PAY_METHODS.map((m) => <option key={m}>{m}</option>)}</select></div>
              <div className="ac-field"><label htmlFor="pp-d">Date</label><input id="pp-d" type="date" className="ac-input" value={form.date} max={todayISO()} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
            </div>
            <div className="ac-field"><label htmlFor="pp-n">Note</label><input id="pp-n" className="ac-input" maxLength={200} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
          </>
        )}
      </Modal>

      <Modal open={!!cancelling} onClose={() => !busy && setCancelling(null)} title="Cancel this purchase?" width={460}
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setCancelling(null)} disabled={busy}>Keep it</button><button className="ac-btn ac-btn-danger" onClick={confirmCancel} disabled={busy}>{busy ? "Cancelling…" : "Cancel purchase"}</button></>}>
        {cancelling && <p className="inv-hint"><b>{cancelling.purchaseNumber}</b> from {cancelling.supplier?.name} ({formatINR(cancelling.totalAmount)}) will be cancelled and removed from payables and input GST.{cancelling.stockMoves?.length > 0 && " The stock it added will be taken out again."}</p>}
      </Modal>
    </div>
  );
};

export default PurchaseList;

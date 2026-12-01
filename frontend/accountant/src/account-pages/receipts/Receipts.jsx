import React, { useContext, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "./Receipts.css";
import { Context } from "../../context/Context";
import { downloadCSV, formatDate, formatINR, todayISO, formatINRWhole } from "../../utils/format";

/** Every payment received against invoices, newest first. Built from the loaded invoices. */
const Receipts = () => {
  const { invoices } = useContext(Context);
  const [method, setMethod] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");

  const all = useMemo(() => {
    const rows = [];
    invoices.forEach((inv) => {
      (inv.payments || []).forEach((p) => rows.push({
        id: p._id, date: p.date, amount: p.amount, method: p.method || "Cash", note: p.note,
        invoiceNumber: inv.invoiceNumber, customer: inv.customer?.name || "—", invoiceId: inv._id,
        credit: p.method === "Credit Note",
      }));
    });
    return rows.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [invoices]);

  const methods = useMemo(() => [...new Set(all.map((r) => r.method))], [all]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const f = from ? new Date(from) : null;
    const t = to ? new Date(to + "T23:59:59") : null;
    return all.filter((r) => {
      if (method !== "all" && r.method !== method) return false;
      const d = new Date(r.date);
      if (f && d < f) return false;
      if (t && d > t) return false;
      return !q || [r.customer, r.invoiceNumber, r.note].some((v) => (v || "").toLowerCase().includes(q));
    });
  }, [all, method, from, to, search]);

  const cash = shown.filter((r) => !r.credit);
  const totalCash = cash.reduce((s, r) => s + r.amount, 0);
  const totalCredit = shown.filter((r) => r.credit).reduce((s, r) => s + r.amount, 0);
  const byMethod = Object.entries(cash.reduce((m, r) => ({ ...m, [r.method]: (m[r.method] || 0) + r.amount }), {})).sort((a, b) => b[1] - a[1]);

  const exportCSV = () => downloadCSV(`receipts-${todayISO()}.csv`, [
    ["Date", "Customer", "Invoice", "Method", "Amount", "Note"],
    ...shown.map((r) => [formatDate(r.date), r.customer, r.invoiceNumber, r.method, r.amount, r.note]),
  ]);

  return (
    <div className="rc">
      <div className="ac-page-head">
        <div>
          <h1>Receipts</h1>
          <p>All money received against your invoices. Record new payments from the Invoices page.</p>
        </div>
        <div className="ac-actions">
          <button className="ac-btn ac-btn-ghost" onClick={exportCSV} disabled={!shown.length}><i className="fa-solid fa-file-csv" /> Export</button>
          <Link to="/503/invoice" className="ac-btn ac-btn-primary"><i className="fa-solid fa-indian-rupee-sign" /> Record a payment</Link>
        </div>
      </div>

      <div className="rc-stats">
        <div className="ac-card"><span>Money received</span><b className="rc-green">{formatINRWhole(totalCash)}</b></div>
        <div className="ac-card"><span>Credit note adjustments</span><b>{formatINRWhole(totalCredit)}</b></div>
        <div className="ac-card"><span>Entries</span><b>{shown.length}</b></div>
      </div>

      {byMethod.length > 0 && (
        <div className="ac-card rc-methods">
          {byMethod.map(([m, v]) => <div key={m}><span>{m}</span><b>{formatINR(v)}</b></div>)}
        </div>
      )}

      <div className="ac-card rc-panel">
        <div className="rc-filters">
          <div className="ac-search"><i className="fa-solid fa-magnifying-glass" /><input className="ac-input" placeholder="Search customer or invoice" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <select className="ac-select" value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Method">
            <option value="all">All methods</option>
            {methods.map((m) => <option key={m}>{m}</option>)}
          </select>
          <input type="date" className="ac-input" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
          <input type="date" className="ac-input" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
        </div>

        <div className="ac-table-wrap">
          <table className="ac-table stack">
            <thead><tr><th>Date</th><th>Customer</th><th>Invoice</th><th>Method</th><th className="num">Amount</th></tr></thead>
            <tbody>
              {shown.length === 0 ? (
                <tr><td colSpan="5"><div className="ac-empty"><i className="fa-solid fa-indian-rupee-sign" /><strong>{all.length ? "No receipts match" : "No payments yet"}</strong><p>{all.length ? "Try different filters." : "Payments you record against invoices appear here."}</p></div></td></tr>
              ) : shown.map((r) => (
                <tr key={r.id}>
                  <td data-label="Date">{formatDate(r.date)}</td>
                  <td data-label="Customer" className="strong">{r.customer}</td>
                  <td data-label="Invoice">{r.invoiceNumber}</td>
                  <td data-label="Method"><span className={`ac-badge ${r.credit ? "ac-badge-amber" : "ac-badge-green"}`}>{r.method}</span>{r.note && <span className="sub">{r.note}</span>}</td>
                  <td data-label="Amount" className="num strong">{formatINR(r.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Receipts;

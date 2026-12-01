import React, { useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./Reports.css";
import { Context } from "../../context/Context";
import { authHeaders, downloadCSV, formatDate, formatINR, todayISO } from "../../utils/format";

const TABS = [
  { key: "gst", label: "GST summary", icon: "fa-percent" },
  { key: "aging", label: "Receivables ageing", icon: "fa-hourglass-half" },
  { key: "register", label: "Sales register", icon: "fa-book" },
];

const FY_START = (() => { const n = new Date(); return new Date(n.getMonth() >= 3 ? n.getFullYear() : n.getFullYear() - 1, 3, 1); })();
const sum = (arr, fn) => Math.round(arr.reduce((s, x) => s + (Number(fn(x)) || 0), 0) * 100) / 100;
const mk = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`; };

const Reports = () => {
  const { API_URL, invoices } = useContext(Context);
  const [tab, setTab] = useState("gst");
  const [from, setFrom] = useState(FY_START.toISOString().slice(0, 10));
  const [to, setTo] = useState(todayISO());

  // credit notes and expenses live behind newer endpoints; the reports still work without them
  const [credits, setCredits] = useState([]);
  const [expenses, setExpenses] = useState([]);
  useEffect(() => {
    axios.get(`${API_URL}/documents/list`, authHeaders()).then((r) => setCredits((r.data.documents || []).filter((d) => ["creditnote", "salesreturn"].includes(d.type) && d.status === "issued"))).catch(() => {});
    axios.get(`${API_URL}/expenses/get`, authHeaders()).then((r) => setExpenses(r.data.expenses || [])).catch(() => {});
  }, [API_URL]);

  const inRange = (x) => {
    const d = new Date(x.date || x.createdAt);
    return d >= new Date(from) && d <= new Date(to + "T23:59:59");
  };
  const live = useMemo(() => invoices.filter((i) => i.displayStatus !== "cancelled" && i.status !== "cancelled").filter(inRange), [invoices, from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- GST summary by month ----------
  const gstRows = useMemo(() => {
    const map = {};
    const row = (k) => map[k] || (map[k] = { month: k, taxable: 0, cgst: 0, sgst: 0, igst: 0, cnGst: 0, inputGst: 0 });
    live.forEach((i) => { const r = row(mk(i.date || i.createdAt)); r.taxable += i.subTotal || 0; r.cgst += i.cgst || 0; r.sgst += i.sgst || 0; r.igst += i.igst || 0; });
    credits.filter(inRange).forEach((c) => { row(mk(c.date)).cnGst += (c.cgst || 0) + (c.sgst || 0) + (c.igst || 0); });
    expenses.filter(inRange).forEach((e) => { row(mk(e.date)).inputGst += e.gstAmount || 0; });
    return Object.values(map).sort((a, b) => a.month.localeCompare(b.month)).map((r) => ({ ...r, output: r.cgst + r.sgst + r.igst, payable: r.cgst + r.sgst + r.igst - r.cnGst - r.inputGst }));
  }, [live, credits, expenses, from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  const gstTotals = {
    taxable: sum(gstRows, (r) => r.taxable), cgst: sum(gstRows, (r) => r.cgst), sgst: sum(gstRows, (r) => r.sgst), igst: sum(gstRows, (r) => r.igst),
    cnGst: sum(gstRows, (r) => r.cnGst), inputGst: sum(gstRows, (r) => r.inputGst), payable: sum(gstRows, (r) => r.payable),
  };

  // ---------- ageing ----------
  const aging = useMemo(() => {
    const now = new Date();
    const buckets = ["Not due", "1–30 days", "31–60 days", "61–90 days", "90+ days"];
    const map = {};
    invoices.filter((i) => i.displayStatus !== "cancelled" && i.status !== "cancelled" && (i.balance || 0) > 0).forEach((i) => {
      const base = new Date(i.dueDate || i.date || i.createdAt);
      const days = Math.floor((now - base) / 86400000);
      const b = days <= 0 ? 0 : days <= 30 ? 1 : days <= 60 ? 2 : days <= 90 ? 3 : 4;
      const key = i.customer?.name || "Unknown";
      const r = map[key] || (map[key] = { name: key, cells: [0, 0, 0, 0, 0], total: 0 });
      r.cells[b] += i.balance; r.total += i.balance;
    });
    const rows = Object.values(map).sort((a, b) => b.total - a.total);
    return { buckets, rows, totals: buckets.map((_, k) => sum(rows, (r) => r.cells[k])), grand: sum(rows, (r) => r.total) };
  }, [invoices]);

  // ---------- export / print ----------
  const exportCurrent = () => {
    if (tab === "gst") {
      downloadCSV(`gst-summary-${from}-to-${to}.csv`, [
        ["Month", "Taxable value", "CGST", "SGST", "IGST", "Output GST", "Credit note GST", "Input GST (expenses)", "Net GST payable"],
        ...gstRows.map((r) => [r.month, r.taxable, r.cgst, r.sgst, r.igst, r.output, r.cnGst, r.inputGst, r.payable]),
      ]);
    } else if (tab === "aging") {
      downloadCSV(`receivables-ageing-${todayISO()}.csv`, [["Customer", ...aging.buckets, "Total"], ...aging.rows.map((r) => [r.name, ...r.cells, r.total])]);
    } else {
      downloadCSV(`sales-register-${from}-to-${to}.csv`, [
        ["Invoice", "Date", "Customer", "GSTIN", "Place of supply", "Taxable", "CGST", "SGST", "IGST", "Total", "Received", "Balance"],
        ...live.map((i) => [i.invoiceNumber, formatDate(i.date || i.createdAt), i.customer?.name, i.customer?.customerGst, i.placeOfSupply, i.subTotal, i.cgst, i.sgst, i.igst, i.totalAmount, i.paidAmount || 0, i.balance]),
      ]);
    }
  };

  return (
    <div className="rp">
      <div className="ac-page-head">
        <div>
          <h1>Reports</h1>
          <p>Figures your accountant will ask for — ready to export or print.</p>
        </div>
        <div className="ac-actions">
          <button className="ac-btn ac-btn-ghost" onClick={() => window.print()}><i className="fa-solid fa-print" /> Print</button>
          <button className="ac-btn ac-btn-primary" onClick={exportCurrent}><i className="fa-solid fa-file-csv" /> Export CSV</button>
        </div>
      </div>

      <div className="ac-card rp-panel">
        <div className="ac-tabs rp-tabs">
          {TABS.map((t) => <button key={t.key} className={`ac-tab ${tab === t.key ? "active" : ""}`} onClick={() => setTab(t.key)}><i className={`fa-solid ${t.icon}`} /> {t.label}</button>)}
        </div>

        {tab !== "aging" && (
          <div className="rp-range">
            <label>From <input type="date" className="ac-input" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
            <label>To <input type="date" className="ac-input" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label>
          </div>
        )}

        {tab === "gst" && (
          <>
            <div className="rp-kpis">
              <div><span>Output GST</span><b>{formatINR(gstTotals.cgst + gstTotals.sgst + gstTotals.igst)}</b></div>
              <div><span>Less: credit notes</span><b>{formatINR(gstTotals.cnGst)}</b></div>
              <div><span>Less: input GST</span><b>{formatINR(gstTotals.inputGst)}</b></div>
              <div className="hl"><span>Net GST payable</span><b>{formatINR(gstTotals.payable)}</b></div>
            </div>
            <div className="ac-table-wrap">
              <table className="ac-table stack">
                <thead><tr><th>Month</th><th className="num">Taxable</th><th className="num">CGST</th><th className="num">SGST</th><th className="num">IGST</th><th className="num">Credit notes</th><th className="num">Input GST</th><th className="num">Payable</th></tr></thead>
                <tbody>
                  {gstRows.length === 0 ? <tr><td colSpan="8"><div className="ac-empty"><i className="fa-solid fa-percent" /><strong>No data in this period</strong></div></td></tr> : gstRows.map((r) => (
                    <tr key={r.month}>
                      <td data-label="Month" className="strong">{new Date(r.month + "-01").toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</td>
                      <td data-label="Taxable" className="num">{formatINR(r.taxable)}</td><td data-label="CGST" className="num">{formatINR(r.cgst)}</td>
                      <td data-label="SGST" className="num">{formatINR(r.sgst)}</td><td data-label="IGST" className="num">{formatINR(r.igst)}</td>
                      <td data-label="Credit notes" className="num">{formatINR(r.cnGst)}</td><td data-label="Input GST" className="num">{formatINR(r.inputGst)}</td>
                      <td data-label="Payable" className="num strong">{formatINR(r.payable)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="rp-note">Indicative summary from your Bookwise data. File returns using your GST portal figures and confirm with your accountant.</p>
          </>
        )}

        {tab === "aging" && (
          <>
            <div className="rp-kpis"><div className="hl"><span>Total receivable</span><b>{formatINR(aging.grand)}</b></div>
              {aging.buckets.slice(1).map((b, k) => <div key={b}><span>{b}</span><b>{formatINR(aging.totals[k + 1])}</b></div>)}</div>
            <div className="ac-table-wrap">
              <table className="ac-table stack">
                <thead><tr><th>Customer</th>{aging.buckets.map((b) => <th key={b} className="num">{b}</th>)}<th className="num">Total</th></tr></thead>
                <tbody>
                  {aging.rows.length === 0 ? <tr><td colSpan="7"><div className="ac-empty"><i className="fa-solid fa-circle-check" /><strong>Nothing outstanding</strong><p>Every invoice is settled.</p></div></td></tr> : aging.rows.map((r) => (
                    <tr key={r.name}>
                      <td data-label="Customer" className="strong">{r.name}</td>
                      {r.cells.map((c, k) => <td key={k} data-label={aging.buckets[k]} className={`num ${k > 2 && c ? "rp-red" : ""}`}>{c ? formatINR(c) : "—"}</td>)}
                      <td data-label="Total" className="num strong">{formatINR(r.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "register" && (
          <div className="ac-table-wrap">
            <table className="ac-table stack">
              <thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th className="num">Taxable</th><th className="num">GST</th><th className="num">Total</th><th className="num">Balance</th></tr></thead>
              <tbody>
                {live.length === 0 ? <tr><td colSpan="7"><div className="ac-empty"><i className="fa-solid fa-book" /><strong>No invoices in this period</strong></div></td></tr> : live.map((i) => (
                  <tr key={i._id}>
                    <td data-label="Invoice" className="strong">{i.invoiceNumber}</td><td data-label="Date">{formatDate(i.date || i.createdAt)}</td>
                    <td data-label="Customer">{i.customer?.name}{i.customer?.customerGst && <span className="sub">{i.customer.customerGst}</span>}</td>
                    <td data-label="Taxable" className="num">{formatINR(i.subTotal)}</td><td data-label="GST" className="num">{formatINR((i.cgst || 0) + (i.sgst || 0) + (i.igst || 0))}</td>
                    <td data-label="Total" className="num strong">{formatINR(i.totalAmount)}</td><td data-label="Balance" className="num">{formatINR(i.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;

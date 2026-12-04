import React, { useContext, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import "./AccountantView.css";
import { Context } from "../../context/Context";
import { assests } from "../../assets/assests";
import { downloadCSV, formatDate, formatINR } from "../../utils/format";

const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const sum = (arr, fn) => r2(arr.reduce((s, x) => s + (Number(fn(x)) || 0), 0));
const mk = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`; };
const gstOf = (x) => (x.cgst || 0) + (x.sgst || 0) + (x.igst || 0);
const monthName = (k) => new Date(`${k}-01`).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

const TABS = [
  { key: "summary", label: "GST by month" },
  { key: "sales", label: "Sales" },
  { key: "credits", label: "Credit notes" },
  { key: "purchases", label: "Purchases" },
  { key: "expenses", label: "Expenses" },
];

/**
 * What the owner's accountant sees from the link they were sent. Read-only, no login.
 * The token in the address is the key; the owner can switch it off at any time.
 */
const AccountantView = () => {
  const { token } = useParams();
  const { API_URL } = useContext(Context);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("summary");
  const [month, setMonth] = useState("all");

  useEffect(() => {
    axios.get(`${API_URL}/public/accountant/${token}`)
      .then((r) => { setData(r.data); document.title = `${r.data.business.name} · Accountant view`; })
      .catch((e) => setError(e.response?.data?.message || "This link could not be opened."));
    const meta = document.createElement("meta");
    meta.name = "robots"; meta.content = "noindex,nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [API_URL, token]);

  const months = useMemo(() => {
    if (!data) return [];
    const set = new Set();
    [...data.invoices, ...data.creditNotes, ...data.expenses, ...data.purchases].forEach((x) => x.date && set.add(mk(x.date)));
    return [...set].sort().reverse();
  }, [data]);

  const pick = (rows) => (month === "all" ? rows : rows.filter((x) => mk(x.date) === month));
  const inv = useMemo(() => (data ? pick(data.invoices) : []), [data, month]);          // eslint-disable-line react-hooks/exhaustive-deps
  const cn = useMemo(() => (data ? pick(data.creditNotes) : []), [data, month]);        // eslint-disable-line react-hooks/exhaustive-deps
  const pur = useMemo(() => (data ? pick(data.purchases) : []), [data, month]);         // eslint-disable-line react-hooks/exhaustive-deps
  const exp = useMemo(() => (data ? pick(data.expenses) : []), [data, month]);          // eslint-disable-line react-hooks/exhaustive-deps

  const summary = useMemo(() => {
    if (!data) return [];
    return months.slice().reverse().map((k) => {
      const i = data.invoices.filter((x) => mk(x.date) === k), c = data.creditNotes.filter((x) => mk(x.date) === k);
      const p = data.purchases.filter((x) => mk(x.date) === k), e = data.expenses.filter((x) => mk(x.date) === k);
      const row = { month: k, taxable: sum(i, (x) => x.subTotal), output: sum(i, gstOf), cn: sum(c, gstOf), inputP: sum(p, gstOf), inputE: sum(e, (x) => x.gstAmount) };
      return { ...row, payable: r2(row.output - row.cn - row.inputP - row.inputE) };
    });
  }, [data, months]);

  if (error) return <div className="av av-center"><div className="av-card"><h1>Link not available</h1><p>{error}</p></div></div>;
  if (!data) return <div className="av av-center"><div className="av-skel" /></div>;

  const csv = {
    summary: () => downloadCSV("gst-by-month.csv", [["Month", "Taxable sales", "Output GST", "Credit note GST", "Input GST (purchases)", "Input GST (expenses)", "Net GST"], ...summary.map((r) => [r.month, r.taxable, r.output, r.cn, r.inputP, r.inputE, r.payable])]),
    sales: () => downloadCSV(`sales-${month}.csv`, [["Invoice", "Date", "Customer", "GSTIN", "Place of supply", "Taxable", "CGST", "SGST", "IGST", "Total", "Received", "Balance"], ...inv.map((i) => [i.invoiceNumber, formatDate(i.date), i.customer?.name, i.customer?.customerGst, i.placeOfSupply, i.subTotal, i.cgst, i.sgst, i.igst, i.totalAmount, i.paidAmount, i.balance])]),
    credits: () => downloadCSV(`credit-notes-${month}.csv`, [["Note", "Type", "Date", "Customer", "GSTIN", "Against invoice", "Taxable", "CGST", "SGST", "IGST", "Total"], ...cn.map((c) => [c.docNumber, c.type, formatDate(c.date), c.customer?.name, c.customer?.customerGst, c.refInvoice?.invoiceNumber, c.subTotal, c.cgst, c.sgst, c.igst, c.totalAmount])]),
    purchases: () => downloadCSV(`purchases-${month}.csv`, [["Our no.", "Supplier bill", "Date", "Supplier", "GSTIN", "Taxable", "CGST", "SGST", "IGST", "Total", "Paid"], ...pur.map((p) => [p.purchaseNumber, p.billNumber, formatDate(p.date), p.supplier?.name, p.supplier?.gst, p.subTotal, p.cgst, p.sgst, p.igst, p.totalAmount, p.paidAmount])]),
    expenses: () => downloadCSV(`expenses-${month}.csv`, [["Date", "Category", "Vendor", "Bill no.", "Amount", "GST %", "GST", "Total", "Paid by"], ...exp.map((e) => [formatDate(e.date), e.category, e.vendor, e.billNumber, e.amount, e.gstRate, e.gstAmount, e.totalAmount, e.paymentMode])]),
  };

  const total = (rows, fn) => formatINR(sum(rows, fn));

  return (
    <div className="av">
      <header className="av-top">
<<<<<<< HEAD
        <img src={assests.logo} width="64" height="64" alt="Bookwise" />
=======
        <img src={assests.logo} alt="Bookwisely" />
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6
        <span><i className="fa-solid fa-lock" /> Read-only view · link valid until {formatDate(data.expiresAt)}</span>
      </header>

      <main className="av-main">
        <div className="av-title">
          <div>
            <h1>{data.business.name}</h1>
            <p>{data.business.gstin ? `GSTIN ${data.business.gstin} · ` : ""}Last 18 months · as on {formatDate(data.generatedAt)}</p>
          </div>
          <div className="av-actions">
            {tab !== "summary" && (
              <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month">
                <option value="all">All months</option>
                {months.map((k) => <option key={k} value={k}>{monthName(k)}</option>)}
              </select>
            )}
            <button className="av-btn" onClick={csv[tab]}><i className="fa-solid fa-file-csv" /> Download CSV</button>
          </div>
        </div>

        <nav className="av-tabs" role="tablist">
          {TABS.map((t) => <button key={t.key} role="tab" aria-selected={tab === t.key} className={tab === t.key ? "on" : ""} onClick={() => setTab(t.key)}>{t.label}</button>)}
        </nav>

        <div className="av-card av-scroll">
          {tab === "summary" && (
            <table>
              <thead><tr><th>Month</th><th className="n">Taxable sales</th><th className="n">Output GST</th><th className="n">Credit notes</th><th className="n">Input (purchases)</th><th className="n">Input (expenses)</th><th className="n">Net GST</th></tr></thead>
              <tbody>
                {summary.map((r) => <tr key={r.month}><td>{monthName(r.month)}</td><td className="n">{formatINR(r.taxable)}</td><td className="n">{formatINR(r.output)}</td><td className="n">{formatINR(r.cn)}</td><td className="n">{formatINR(r.inputP)}</td><td className="n">{formatINR(r.inputE)}</td><td className="n b">{formatINR(r.payable)}</td></tr>)}
                {summary.length === 0 && <tr><td colSpan="7" className="none">No data yet.</td></tr>}
              </tbody>
              {summary.length > 0 && <tfoot><tr><td>Total</td><td className="n">{total(summary, (r) => r.taxable)}</td><td className="n">{total(summary, (r) => r.output)}</td><td className="n">{total(summary, (r) => r.cn)}</td><td className="n">{total(summary, (r) => r.inputP)}</td><td className="n">{total(summary, (r) => r.inputE)}</td><td className="n">{total(summary, (r) => r.payable)}</td></tr></tfoot>}
            </table>
          )}

          {tab === "sales" && (
            <table>
              <thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th className="n">Taxable</th><th className="n">GST</th><th className="n">Total</th><th className="n">Balance</th></tr></thead>
              <tbody>
                {inv.map((i) => <tr key={i._id}><td>{i.invoiceNumber}</td><td>{formatDate(i.date)}</td><td>{i.customer?.name}{i.customer?.customerGst && <small>{i.customer.customerGst}</small>}</td><td className="n">{formatINR(i.subTotal)}</td><td className="n">{formatINR(gstOf(i))}</td><td className="n b">{formatINR(i.totalAmount)}</td><td className="n">{formatINR(i.balance)}</td></tr>)}
                {inv.length === 0 && <tr><td colSpan="7" className="none">Nothing for this period.</td></tr>}
              </tbody>
              {inv.length > 0 && <tfoot><tr><td colSpan="3">Total ({inv.length})</td><td className="n">{total(inv, (i) => i.subTotal)}</td><td className="n">{total(inv, gstOf)}</td><td className="n">{total(inv, (i) => i.totalAmount)}</td><td className="n">{total(inv, (i) => i.balance)}</td></tr></tfoot>}
            </table>
          )}

          {tab === "credits" && (
            <table>
              <thead><tr><th>Note</th><th>Date</th><th>Customer</th><th>Against</th><th className="n">Taxable</th><th className="n">GST</th><th className="n">Total</th></tr></thead>
              <tbody>
                {cn.map((c) => <tr key={c._id}><td>{c.docNumber}</td><td>{formatDate(c.date)}</td><td>{c.customer?.name}</td><td>{c.refInvoice?.invoiceNumber || "—"}</td><td className="n">{formatINR(c.subTotal)}</td><td className="n">{formatINR(gstOf(c))}</td><td className="n b">{formatINR(c.totalAmount)}</td></tr>)}
                {cn.length === 0 && <tr><td colSpan="7" className="none">Nothing for this period.</td></tr>}
              </tbody>
            </table>
          )}

          {tab === "purchases" && (
            <table>
              <thead><tr><th>Bill</th><th>Date</th><th>Supplier</th><th className="n">Taxable</th><th className="n">GST</th><th className="n">Total</th><th className="n">Unpaid</th></tr></thead>
              <tbody>
                {pur.map((p) => <tr key={p._id}><td>{p.billNumber || p.purchaseNumber}</td><td>{formatDate(p.date)}</td><td>{p.supplier?.name}{p.supplier?.gst && <small>{p.supplier.gst}</small>}</td><td className="n">{formatINR(p.subTotal)}</td><td className="n">{formatINR(gstOf(p))}</td><td className="n b">{formatINR(p.totalAmount)}</td><td className="n">{formatINR(p.balance)}</td></tr>)}
                {pur.length === 0 && <tr><td colSpan="7" className="none">Nothing for this period.</td></tr>}
              </tbody>
              {pur.length > 0 && <tfoot><tr><td colSpan="3">Total ({pur.length})</td><td className="n">{total(pur, (p) => p.subTotal)}</td><td className="n">{total(pur, gstOf)}</td><td className="n">{total(pur, (p) => p.totalAmount)}</td><td className="n">{total(pur, (p) => p.balance)}</td></tr></tfoot>}
            </table>
          )}

          {tab === "expenses" && (
            <table>
              <thead><tr><th>Date</th><th>Category</th><th>Vendor</th><th className="n">Amount</th><th className="n">GST</th><th className="n">Total</th></tr></thead>
              <tbody>
                {exp.map((e) => <tr key={e._id}><td>{formatDate(e.date)}</td><td>{e.category}</td><td>{e.vendor || "—"}{e.billNumber && <small>Bill {e.billNumber}</small>}</td><td className="n">{formatINR(e.amount)}</td><td className="n">{formatINR(e.gstAmount)}</td><td className="n b">{formatINR(e.totalAmount)}</td></tr>)}
                {exp.length === 0 && <tr><td colSpan="6" className="none">Nothing for this period.</td></tr>}
              </tbody>
              {exp.length > 0 && <tfoot><tr><td colSpan="3">Total ({exp.length})</td><td className="n">{total(exp, (e) => e.amount)}</td><td className="n">{total(exp, (e) => e.gstAmount)}</td><td className="n">{total(exp, (e) => e.totalAmount)}</td></tr></tfoot>}
            </table>
          )}
        </div>
        <p className="av-fine">Figures come straight from the owner's Bookwisely records. Input GST assumes every purchase and expense GST amount is eligible; please confirm eligibility before claiming.</p>
      </main>
    </div>
  );
};

export default AccountantView;

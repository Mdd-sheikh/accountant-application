import React, { useContext, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import "./Ledger.css";
import { Context } from "../../context/Context";
import { downloadCSV, formatDate, formatINR, formatINRWhole, todayISO } from "../../utils/format";

/** A customer's account: every invoice (debit), payment and credit note (credit), with a running balance. */
const Ledger = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { UserCustomerData, invoices, companyList } = useContext(Context);
  const customer = UserCustomerData.find((c) => c._id === id);

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const mine = useMemo(
    () => invoices.filter((i) => i.displayStatus !== "cancelled" && (String(i.customer?.customerId) === id || (!i.customer?.customerId && customer && i.customer?.name === customer.name))),
    [invoices, id, customer]
  );

  // every movement on the account, oldest first
  const all = useMemo(() => {
    const rows = [];
    mine.forEach((i) => {
      rows.push({ date: new Date(i.date || i.createdAt), order: 0, type: "Invoice", ref: i.invoiceNumber, debit: i.totalAmount || 0, credit: 0 });
      (i.payments || []).forEach((p) => {
        const credit = p.method === "Credit Note";
        rows.push({ date: new Date(p.date), order: 1, type: credit ? "Credit note" : "Payment", ref: `${i.invoiceNumber}${credit ? "" : ` · ${p.method || "Cash"}`}`, debit: 0, credit: p.amount || 0 });
      });
    });
    return rows.sort((a, b) => a.date - b.date || a.order - b.order);
  }, [mine]);

  const { opening, rows } = useMemo(() => {
    const f = from ? new Date(from) : null;
    const t = to ? new Date(to + "T23:59:59") : null;
    let balance = 0;
    let opening = 0;
    const out = [];
    all.forEach((r) => {
      const next = balance + r.debit - r.credit;
      if (f && r.date < f) { opening = next; balance = next; return; }
      if (t && r.date > t) return;
      balance = next;
      out.push({ ...r, balance });
    });
    return { opening, rows: out };
  }, [all, from, to]);

  const totals = useMemo(() => ({
    billed: rows.reduce((s, r) => s + r.debit, 0),
    received: rows.filter((r) => r.type === "Payment").reduce((s, r) => s + r.credit, 0),
    credits: rows.filter((r) => r.type === "Credit note").reduce((s, r) => s + r.credit, 0),
  }), [rows]);
  const closing = rows.length ? rows[rows.length - 1].balance : opening;

  if (!customer) {
    return (
      <div className="lg">
        <div className="ac-card ac-empty">
          <i className="fa-solid fa-user-slash" />
          <strong>Customer not found</strong>
          <p>They may have been deleted.</p>
          <Link to="/503/customer" className="ac-btn ac-btn-primary" style={{ marginTop: 12 }}>Back to parties</Link>
        </div>
      </div>
    );
  }

  const company = companyList?.[0];
  const phone = String(customer.phone || "").replace(/\D/g, "");
  const wa = phone.length === 10 ? `91${phone}` : phone;
  const message = `Hello ${customer.name},\n\nThis is a statement of your account with ${company?.compnayName || "us"}${from || to ? ` (${from ? formatDate(from) : "start"} to ${to ? formatDate(to) : "today"})` : ""}.\nBilled: ${formatINR(totals.billed)}\nPaid: ${formatINR(totals.received + totals.credits)}\n*Balance due: ${formatINR(closing)}*\n\nThank you.`;

  const exportCSV = () => downloadCSV(`ledger-${customer.name.replace(/\W+/g, "-")}-${todayISO()}.csv`, [
    ["Date", "Type", "Reference", "Debit", "Credit", "Balance"],
    ...(opening ? [["", "Opening balance", "", "", "", opening]] : []),
    ...rows.map((r) => [formatDate(r.date), r.type, r.ref, r.debit || "", r.credit || "", r.balance]),
  ]);

  return (
    <div className="lg">
      <div className="ac-page-head lg-noprint">
        <div>
          <button className="lg-back" onClick={() => navigate(-1)}><i className="fa-solid fa-arrow-left" /> Back</button>
          <h1>{customer.name}</h1>
          <p>Account statement{customer.gstNumber ? ` · GSTIN ${customer.gstNumber}` : ""}</p>
        </div>
        <div className="ac-actions">
          <button className="ac-btn ac-btn-ghost" onClick={() => window.print()}><i className="fa-solid fa-print" /> Print</button>
          <button className="ac-btn ac-btn-ghost" onClick={exportCSV} disabled={!rows.length}><i className="fa-solid fa-file-csv" /> CSV</button>
          <a className="ac-btn ac-btn-primary" href={`https://wa.me/${wa}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
            <i className="fa-brands fa-whatsapp" /> Send balance
          </a>
        </div>
      </div>

      <div className="lg-print-head">
        <h2>{company?.compnayName}</h2>
        <p>Statement of account — {customer.name} · {formatDate(new Date())}</p>
      </div>

      <div className="lg-stats">
        <div className="ac-card"><span>Billed</span><b>{formatINRWhole(totals.billed)}</b></div>
        <div className="ac-card"><span>Paid</span><b className="lg-green">{formatINRWhole(totals.received)}</b></div>
        <div className="ac-card"><span>Credit notes</span><b>{formatINRWhole(totals.credits)}</b></div>
        <div className="ac-card lg-due"><span>Balance due</span><b>{formatINRWhole(closing)}</b></div>
      </div>

      <div className="ac-card lg-panel">
        <div className="lg-range lg-noprint">
          <label>From <input type="date" className="ac-input" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>To <input type="date" className="ac-input" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
          {(from || to) && <button className="ac-btn ac-btn-ghost ac-btn-sm" onClick={() => { setFrom(""); setTo(""); }}>Clear</button>}
        </div>

        <div className="ac-table-wrap">
          <table className="ac-table stack">
            <thead><tr><th>Date</th><th>Type</th><th>Reference</th><th className="num">Debit</th><th className="num">Credit</th><th className="num">Balance</th></tr></thead>
            <tbody>
              {opening !== 0 && (
                <tr className="lg-open"><td colSpan="5">Opening balance</td><td className="num strong">{formatINR(opening)}</td></tr>
              )}
              {rows.length === 0 ? (
                <tr><td colSpan="6"><div className="ac-empty"><i className="fa-solid fa-book" /><strong>No transactions{from || to ? " in this period" : " yet"}</strong><p>Invoices and payments for this customer appear here.</p></div></td></tr>
              ) : rows.map((r, i) => (
                <tr key={i}>
                  <td data-label="Date">{formatDate(r.date)}</td>
                  <td data-label="Type"><span className={`ac-badge ${r.type === "Invoice" ? "ac-badge-blue" : r.type === "Payment" ? "ac-badge-green" : "ac-badge-amber"}`}>{r.type}</span></td>
                  <td data-label="Reference" className="strong">{r.ref}</td>
                  <td data-label="Debit" className="num">{r.debit ? formatINR(r.debit) : "—"}</td>
                  <td data-label="Credit" className="num">{r.credit ? formatINR(r.credit) : "—"}</td>
                  <td data-label="Balance" className="num strong">{formatINR(r.balance)}</td>
                </tr>
              ))}
            </tbody>
            {rows.length > 0 && (
              <tfoot><tr><td colSpan="3">Closing balance</td><td data-label="Debit" className="num">{formatINR(totals.billed)}</td><td data-label="Credit" className="num">{formatINR(totals.received + totals.credits)}</td><td data-label="Balance" className="num strong">{formatINR(closing)}</td></tr></tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};

export default Ledger;

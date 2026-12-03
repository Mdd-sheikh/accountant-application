import React, { useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import "./GstFiling.css";
import { Context } from "../../context/Context";
import { authHeaders, downloadCSV, formatDate, formatINR } from "../../utils/format";
import FeatureGate from "../components/FeatureGate";

const GSTIN_RE = /^(0[1-9]|[12]\d|3[0-8]|97|99)[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const sum = (arr, fn) => r2(arr.reduce((s, x) => s + (Number(fn(x)) || 0), 0));
const stateCode = (pos) => (String(pos || "").match(/^\s*(\d{2})/) || [])[1] || "";
const DAY = 86400000;

// the month before today, as "YYYY-MM": the one people are usually filing for
const defaultMonth = () => {
  const n = new Date();
  const d = new Date(n.getFullYear(), n.getMonth() - 1, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

// monthly filers: GSTR-1 by the 11th and GSTR-3B by the 20th of the following month
const dueDates = (month) => {
  const [y, m] = month.split("-").map(Number);
  return [
    { form: "GSTR-1", what: "Sales details", date: new Date(y, m, 11) },
    { form: "GSTR-3B", what: "Summary return and tax payment", date: new Date(y, m, 20) },
  ];
};

const daysFromToday = (d) => Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / DAY);

// each invoice / credit note split by GST rate (what the portal wants), from its saved line items
const byRate = (doc) => {
  const map = {};
  (doc.items || []).forEach((it) => {
    const rate = Number(it.gstRate) || 0;
    const taxable = Number(it.taxable) || 0;
    const r = map[rate] || (map[rate] = { rate, taxable: 0 });
    r.taxable += taxable;
  });
  const rows = Object.values(map);
  const inter = (Number(doc.igst) || 0) > 0;
  return rows.map((r) => {
    const tax = r2((r.taxable * r.rate) / 100);
    return { rate: r.rate, taxable: r2(r.taxable), igst: inter ? tax : 0, cgst: inter ? 0 : r2(tax / 2), sgst: inter ? 0 : r2(tax / 2) };
  });
};

const Sec = ({ title, note, count, onDownload, children }) => (
  <section className="ac-card gf-sec">
    <div className="gf-sec-head">
      <div><h2>{title}</h2>{note && <p>{note}</p>}</div>
      <button className="ac-btn ac-btn-ghost ac-btn-sm" onClick={onDownload} disabled={!count}><i className="fa-solid fa-file-csv" /> Download</button>
    </div>
    {count ? <div className="ac-table-wrap">{children}</div> : <p className="gf-none">Nothing for this month.</p>}
  </section>
);

const GstFiling = () => (
  <FeatureGate feature="gst" icon="fa-file-shield"><GstFilingPage /></FeatureGate>
);

const GstFilingPage = () => {
  const { API_URL, invoices, companyList } = useContext(Context);
  const [month, setMonth] = useState(defaultMonth());
  const [credits, setCredits] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [purchases, setPurchases] = useState([]);

  useEffect(() => {
    axios.get(`${API_URL}/documents/list`, authHeaders()).then((r) => setCredits((r.data.documents || []).filter((d) => ["creditnote", "salesreturn"].includes(d.type) && d.status !== "cancelled"))).catch(() => {});
    axios.get(`${API_URL}/expenses/get`, authHeaders()).then((r) => setExpenses(r.data.expenses || [])).catch(() => {});
    axios.get(`${API_URL}/purchases/list`, authHeaders()).then((r) => setPurchases((r.data.purchases || []).filter((p) => p.status !== "cancelled"))).catch(() => {});
  }, [API_URL]);

  const inMonth = (x) => {
    const d = new Date(x.date || x.createdAt);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` === month;
  };

  const sales = useMemo(() => invoices.filter((i) => i.status !== "cancelled" && i.displayStatus !== "cancelled").filter(inMonth), [invoices, month]); // eslint-disable-line react-hooks/exhaustive-deps
  const cn = useMemo(() => credits.filter(inMonth), [credits, month]);                                                                                  // eslint-disable-line react-hooks/exhaustive-deps
  const exp = useMemo(() => expenses.filter(inMonth), [expenses, month]);                                                                               // eslint-disable-line react-hooks/exhaustive-deps
  const pur = useMemo(() => purchases.filter(inMonth), [purchases, month]);                                                                             // eslint-disable-line react-hooks/exhaustive-deps

  const ownGst = companyList?.[0]?.companyGST || "";
  const ownState = stateCode(ownGst);

  // ---------- GSTR-1 ----------
  const g1 = useMemo(() => {
    const b2b = [], b2cl = [], b2cs = {};
    sales.forEach((inv) => {
      const gstin = String(inv.customer?.customerGst || "").trim().toUpperCase();
      const pos = inv.placeOfSupply || "";
      const inter = (inv.igst || 0) > 0;
      if (gstin) {
        byRate(inv).forEach((r) => b2b.push({ gstin, name: inv.customer?.name || "", no: inv.invoiceNumber, date: inv.date || inv.createdAt, value: inv.totalAmount, pos, ...r }));
      } else if (inter && (inv.totalAmount || 0) > 250000) {
        byRate(inv).forEach((r) => b2cl.push({ no: inv.invoiceNumber, date: inv.date || inv.createdAt, value: inv.totalAmount, pos, ...r }));
      } else {
        byRate(inv).forEach((r) => {
          const k = `${pos}|${r.rate}`;
          const x = b2cs[k] || (b2cs[k] = { pos, rate: r.rate, taxable: 0, igst: 0, cgst: 0, sgst: 0 });
          x.taxable += r.taxable; x.igst += r.igst; x.cgst += r.cgst; x.sgst += r.sgst;
        });
      }
    });
    const cdn = [];
    cn.forEach((c) => {
      const gstin = String(c.customer?.customerGst || "").trim().toUpperCase();
      byRate(c).forEach((r) => cdn.push({ registered: !!gstin, gstin, name: c.customer?.name || "", no: c.docNumber, date: c.date || c.createdAt, ref: c.refInvoice?.invoiceNumber || "", value: c.totalAmount, pos: c.placeOfSupply || "", ...r }));
    });
    const hsn = {};
    [...sales.map((d) => ({ d, sign: 1 })), ...cn.map((d) => ({ d, sign: -1 }))].forEach(({ d, sign }) => {
      const inter = (d.igst || 0) > 0;
      (d.items || []).forEach((it) => {
        const k = `${it.hsnCode || "—"}|${it.unit || ""}|${it.gstRate || 0}`;
        const x = hsn[k] || (hsn[k] = { hsn: it.hsnCode || "", unit: it.unit || "", rate: it.gstRate || 0, qty: 0, taxable: 0, igst: 0, cgst: 0, sgst: 0 });
        const tax = Number(it.taxAmount) || 0;
        x.qty += sign * (Number(it.quantity) || 0); x.taxable += sign * (Number(it.taxable) || 0);
        if (inter) x.igst += sign * tax; else { x.cgst += sign * tax / 2; x.sgst += sign * tax / 2; }
      });
    });
    return { b2b, b2cl, b2cs: Object.values(b2cs), cdn, hsn: Object.values(hsn) };
  }, [sales, cn]);

  // ---------- GSTR-3B ----------
  const g3 = useMemo(() => {
    const out = { taxable: sum(sales, (i) => i.subTotal), igst: sum(sales, (i) => i.igst), cgst: sum(sales, (i) => i.cgst), sgst: sum(sales, (i) => i.sgst) };
    const back = { taxable: sum(cn, (c) => c.subTotal), igst: sum(cn, (c) => c.igst), cgst: sum(cn, (c) => c.cgst), sgst: sum(cn, (c) => c.sgst) };
    const net = { taxable: r2(out.taxable - back.taxable), igst: r2(out.igst - back.igst), cgst: r2(out.cgst - back.cgst), sgst: r2(out.sgst - back.sgst) };
    const itcPur = { igst: sum(pur, (p) => p.igst), cgst: sum(pur, (p) => p.cgst), sgst: sum(pur, (p) => p.sgst) };
    const itcExp = sum(exp, (e) => e.gstAmount);            // expenses don't record the CGST / SGST / IGST split
    const itcTotal = r2(itcPur.igst + itcPur.cgst + itcPur.sgst + itcExp);
    const outputTotal = r2(net.igst + net.cgst + net.sgst);
    return { out, back, net, itcPur, itcExp, itcTotal, outputTotal, payable: r2(outputTotal - itcTotal) };
  }, [sales, cn, pur, exp]);

  // ---------- things to fix before filing ----------
  const issues = useMemo(() => {
    const list = [];
    const add = (key, title, hint, docs) => docs.length && list.push({ key, title, hint, docs });
    if (!ownGst) list.push({ key: "own", title: "Your company has no GSTIN", hint: "Add it on the Company page so your returns carry the right number.", docs: [], link: "/503/company" });
    else if (!GSTIN_RE.test(ownGst.toUpperCase())) list.push({ key: "own2", title: "Your company GSTIN looks wrong", hint: "It should be 15 characters, like 27ABCDE1234F1Z5.", docs: [], link: "/503/company" });
    add("badgstin", "Customer GSTIN looks invalid", "Fix it on the Parties page, or the portal will reject the invoice.", sales.filter((i) => i.customer?.customerGst && !GSTIN_RE.test(String(i.customer.customerGst).trim().toUpperCase())));
    add("nopos", "Place of supply is missing", "Open the invoice and pick the state. Tax is split wrongly without it.", sales.filter((i) => !stateCode(i.placeOfSupply)));
    add("nohsn", "Items without an HSN / SAC code", "GSTR-1 asks for HSN on every item. Add it on the Items page.", sales.filter((i) => (i.items || []).some((it) => !String(it.hsnCode || "").trim())));
    add("mismatch", "Tax type doesn't match the states", "Your state and the place of supply are different, but the invoice charges CGST/SGST (or the reverse).",
      sales.filter((i) => ownState && stateCode(i.placeOfSupply) && ((stateCode(i.placeOfSupply) !== ownState) !== ((i.igst || 0) > 0))));
    return list;
  }, [sales, ownGst, ownState]);

  const due = dueDates(month);
  const label = new Date(`${month}-01`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const none = sales.length === 0 && cn.length === 0;

  // ---------- downloads ----------
  const file = (name) => `${name}-${month}.csv`;
  const dl = {
    b2b: () => downloadCSV(file("gstr1-b2b"), [["GSTIN of recipient", "Receiver name", "Invoice number", "Invoice date", "Invoice value", "Place of supply", "Rate %", "Taxable value", "IGST", "CGST", "SGST"],
      ...g1.b2b.map((r) => [r.gstin, r.name, r.no, formatDate(r.date), r.value, r.pos, r.rate, r.taxable, r.igst, r.cgst, r.sgst])]),
    b2cl: () => downloadCSV(file("gstr1-b2c-large"), [["Invoice number", "Invoice date", "Invoice value", "Place of supply", "Rate %", "Taxable value", "IGST"],
      ...g1.b2cl.map((r) => [r.no, formatDate(r.date), r.value, r.pos, r.rate, r.taxable, r.igst])]),
    b2cs: () => downloadCSV(file("gstr1-b2c-small"), [["Place of supply", "Rate %", "Taxable value", "IGST", "CGST", "SGST"],
      ...g1.b2cs.map((r) => [r.pos, r.rate, r2(r.taxable), r2(r.igst), r2(r.cgst), r2(r.sgst)])]),
    cdn: () => downloadCSV(file("gstr1-credit-notes"), [["Type", "GSTIN", "Receiver", "Note number", "Note date", "Against invoice", "Note value", "Place of supply", "Rate %", "Taxable value", "IGST", "CGST", "SGST"],
      ...g1.cdn.map((r) => [r.registered ? "Registered" : "Unregistered", r.gstin, r.name, r.no, formatDate(r.date), r.ref, r.value, r.pos, r.rate, r.taxable, r.igst, r.cgst, r.sgst])]),
    hsn: () => downloadCSV(file("gstr1-hsn"), [["HSN/SAC", "UQC", "Total quantity", "Rate %", "Taxable value", "IGST", "CGST", "SGST"],
      ...g1.hsn.map((r) => [r.hsn, r.unit, r2(r.qty), r.rate, r2(r.taxable), r2(r.igst), r2(r.cgst), r2(r.sgst)])]),
    b3: () => downloadCSV(file("gstr3b-summary"), [["Section", "Taxable value", "IGST", "CGST", "SGST"],
      ["3.1(a) Outward taxable supplies (sales)", g3.out.taxable, g3.out.igst, g3.out.cgst, g3.out.sgst],
      ["Less: credit notes and returns", g3.back.taxable, g3.back.igst, g3.back.cgst, g3.back.sgst],
      ["Net outward supplies", g3.net.taxable, g3.net.igst, g3.net.cgst, g3.net.sgst],
      ["4(A) ITC from purchase bills", "", g3.itcPur.igst, g3.itcPur.cgst, g3.itcPur.sgst],
      ["4(A) ITC from expenses (split not recorded)", "", "", "", g3.itcExp],
      ["Total input tax credit", "", "", "", g3.itcTotal],
      ["Net GST payable", "", "", "", g3.payable]]),
  };

  return (
    <div className="gf">
      <div className="ac-page-head">
        <div>
          <h1>GST filing</h1>
          <p>Everything your accountant needs for {label}, ready to download. Check it, fix anything flagged, then file on the GST portal.</p>
        </div>
        <div className="ac-actions">
          <input type="month" className="ac-input gf-month" value={month} max={new Date().toISOString().slice(0, 7)} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Month" />
        </div>
      </div>

      <div className="gf-due">
        {due.map((d) => {
          const left = daysFromToday(d.date);
          const tone = left < 0 ? "late" : left <= 5 ? "soon" : "ok";
          return (
            <div key={d.form} className={`gf-due-card ${tone}`}>
              <i className={`fa-solid ${left < 0 ? "fa-circle-exclamation" : "fa-calendar-check"}`} />
              <div>
                <b>{d.form} · {d.what}</b>
                <span>Due {formatDate(d.date)} · {left < 0 ? `${-left} day${left === -1 ? "" : "s"} ago` : left === 0 ? "today" : `in ${left} day${left === 1 ? "" : "s"}`}</span>
              </div>
            </div>
          );
        })}
      </div>
      <p className="gf-fine">Due dates shown are for monthly filers. If you file quarterly (QRMP), your dates are different.</p>

      <section className="ac-card gf-check">
        <h2>{issues.length === 0 ? <><i className="fa-solid fa-circle-check gf-green" /> Looks ready to file</> : <><i className="fa-solid fa-triangle-exclamation gf-amber" /> {issues.length} thing{issues.length === 1 ? "" : "s"} to fix first</>}</h2>
        {none && <p className="gf-none">No invoices or credit notes were found for {label}. Choose another month if that's not what you expected.</p>}
        {issues.map((s) => (
          <div key={s.key} className="gf-issue">
            <div><b>{s.title}</b><p>{s.hint}</p></div>
            {s.link ? <Link className="ac-btn ac-btn-ghost ac-btn-sm" to={s.link}>Fix</Link> : (
              <div className="gf-chips">
                {s.docs.slice(0, 8).map((d) => <Link key={d._id} to={`/503/invoice?q=${encodeURIComponent(d.invoiceNumber)}`}>{d.invoiceNumber}</Link>)}
                {s.docs.length > 8 && <span>+{s.docs.length - 8} more</span>}
              </div>
            )}
          </div>
        ))}
      </section>

      <div className="gf-stats">
        <div className="ac-card"><span>Sales (taxable)</span><b>{formatINR(g3.net.taxable)}</b></div>
        <div className="ac-card"><span>Output GST</span><b>{formatINR(g3.outputTotal)}</b></div>
        <div className="ac-card"><span>Input tax credit</span><b>{formatINR(g3.itcTotal)}</b></div>
        <div className="ac-card gf-pay"><span>{g3.payable < 0 ? "Carry-forward credit" : "Net GST to pay"}</span><b>{formatINR(Math.abs(g3.payable))}</b></div>
      </div>

      <h3 className="gf-h">GSTR-3B summary</h3>
      <section className="ac-card gf-sec">
        <div className="gf-sec-head"><div><h2>Tax payable</h2><p>Figures for table 3.1 and 4 of GSTR-3B.</p></div>
          <button className="ac-btn ac-btn-ghost ac-btn-sm" onClick={dl.b3}><i className="fa-solid fa-file-csv" /> Download</button></div>
        <div className="ac-table-wrap">
          <table className="ac-table">
            <thead><tr><th>Section</th><th className="num">Taxable</th><th className="num">IGST</th><th className="num">CGST</th><th className="num">SGST</th></tr></thead>
            <tbody>
              <tr><td>3.1(a) Outward taxable supplies</td><td className="num">{formatINR(g3.out.taxable)}</td><td className="num">{formatINR(g3.out.igst)}</td><td className="num">{formatINR(g3.out.cgst)}</td><td className="num">{formatINR(g3.out.sgst)}</td></tr>
              <tr><td>Less: credit notes and returns</td><td className="num">−{formatINR(g3.back.taxable)}</td><td className="num">−{formatINR(g3.back.igst)}</td><td className="num">−{formatINR(g3.back.cgst)}</td><td className="num">−{formatINR(g3.back.sgst)}</td></tr>
              <tr className="strong"><td>Net outward supplies</td><td className="num">{formatINR(g3.net.taxable)}</td><td className="num">{formatINR(g3.net.igst)}</td><td className="num">{formatINR(g3.net.cgst)}</td><td className="num">{formatINR(g3.net.sgst)}</td></tr>
              <tr><td>4(A) ITC from purchase bills</td><td className="num">—</td><td className="num">{formatINR(g3.itcPur.igst)}</td><td className="num">{formatINR(g3.itcPur.cgst)}</td><td className="num">{formatINR(g3.itcPur.sgst)}</td></tr>
              <tr><td>4(A) ITC from expenses <small>(split not recorded)</small></td><td className="num">—</td><td className="num" colSpan="3">{formatINR(g3.itcExp)}</td></tr>
              <tr className="strong"><td>{g3.payable < 0 ? "Credit to carry forward" : "Net GST payable"}</td><td className="num" colSpan="4">{formatINR(Math.abs(g3.payable))}</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <h3 className="gf-h">GSTR-1 sales details</h3>
      <Sec title="B2B invoices" note="Sales to customers with a GSTIN." count={g1.b2b.length} onDownload={dl.b2b}>
        <table className="ac-table"><thead><tr><th>GSTIN</th><th>Invoice</th><th>Date</th><th className="num">Rate</th><th className="num">Taxable</th><th className="num">IGST</th><th className="num">CGST</th><th className="num">SGST</th></tr></thead>
          <tbody>{g1.b2b.map((r, i) => <tr key={i}><td>{r.gstin}<span className="sub">{r.name}</span></td><td>{r.no}</td><td>{formatDate(r.date)}</td><td className="num">{r.rate}%</td><td className="num">{formatINR(r.taxable)}</td><td className="num">{formatINR(r.igst)}</td><td className="num">{formatINR(r.cgst)}</td><td className="num">{formatINR(r.sgst)}</td></tr>)}</tbody></table>
      </Sec>
      <Sec title="B2C large" note="Interstate sales above ₹2.5 lakh to customers without a GSTIN." count={g1.b2cl.length} onDownload={dl.b2cl}>
        <table className="ac-table"><thead><tr><th>Invoice</th><th>Date</th><th>Place of supply</th><th className="num">Rate</th><th className="num">Taxable</th><th className="num">IGST</th></tr></thead>
          <tbody>{g1.b2cl.map((r, i) => <tr key={i}><td>{r.no}</td><td>{formatDate(r.date)}</td><td>{r.pos}</td><td className="num">{r.rate}%</td><td className="num">{formatINR(r.taxable)}</td><td className="num">{formatINR(r.igst)}</td></tr>)}</tbody></table>
      </Sec>
      <Sec title="B2C small" note="All other sales to customers without a GSTIN, added up by state and rate." count={g1.b2cs.length} onDownload={dl.b2cs}>
        <table className="ac-table"><thead><tr><th>Place of supply</th><th className="num">Rate</th><th className="num">Taxable</th><th className="num">IGST</th><th className="num">CGST</th><th className="num">SGST</th></tr></thead>
          <tbody>{g1.b2cs.map((r, i) => <tr key={i}><td>{r.pos || "—"}</td><td className="num">{r.rate}%</td><td className="num">{formatINR(r.taxable)}</td><td className="num">{formatINR(r.igst)}</td><td className="num">{formatINR(r.cgst)}</td><td className="num">{formatINR(r.sgst)}</td></tr>)}</tbody></table>
      </Sec>
      <Sec title="Credit notes and returns" note="Reduce your tax for the month." count={g1.cdn.length} onDownload={dl.cdn}>
        <table className="ac-table"><thead><tr><th>Note</th><th>Against</th><th>Customer</th><th className="num">Rate</th><th className="num">Taxable</th><th className="num">Tax</th></tr></thead>
          <tbody>{g1.cdn.map((r, i) => <tr key={i}><td>{r.no}</td><td>{r.ref || "—"}</td><td>{r.name}{r.gstin && <span className="sub">{r.gstin}</span>}</td><td className="num">{r.rate}%</td><td className="num">{formatINR(r.taxable)}</td><td className="num">{formatINR(r.igst + r.cgst + r.sgst)}</td></tr>)}</tbody></table>
      </Sec>
      <Sec title="HSN summary" note="Quantity and tax for each HSN / SAC code." count={g1.hsn.length} onDownload={dl.hsn}>
        <table className="ac-table"><thead><tr><th>HSN / SAC</th><th>Unit</th><th className="num">Qty</th><th className="num">Rate</th><th className="num">Taxable</th><th className="num">Tax</th></tr></thead>
          <tbody>{g1.hsn.map((r, i) => <tr key={i}><td>{r.hsn || <em className="gf-red">missing</em>}</td><td>{r.unit}</td><td className="num">{r2(r.qty)}</td><td className="num">{r.rate}%</td><td className="num">{formatINR(r.taxable)}</td><td className="num">{formatINR(r.igst + r.cgst + r.sgst)}</td></tr>)}</tbody></table>
      </Sec>

      <p className="gf-fine">These are working figures from your Bookwisely records, in a layout your accountant can use for GSTR-1 and GSTR-3B. They are not a filing: have your CA review them and file on the GST portal. Input credit assumes every purchase and expense GST amount is eligible.</p>
    </div>
  );
};

export default GstFiling;

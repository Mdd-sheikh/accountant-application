import React, { useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./Counter.css";
import { Context } from "../../context/Context";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import InvoiceViewer, { fromInvoice } from "../components/InvoiceViewer";
import { apiError, authHeaders, downloadPDF, formatINR, formatINRWhole, todayISO } from "../../utils/format";
import { UPI_RE, upiLink, useQr } from "../../utils/upi";
import { isPlanError } from "../../utils/planBus";

/*
 * Counter billing: for a business that bills all day (restaurant, kebab stall, shop, mall counter).
 * Tap items -> take payment (cash / UPI QR / card) -> the bill goes to the customer's phone
 * (they scan a QR, or you send it on WhatsApp / SMS). Every bill is a normal GST invoice.
 */

const METHODS = [
  { id: "Cash", icon: "fa-money-bill-wave", label: "Cash" },
  { id: "UPI", icon: "fa-qrcode", label: "UPI QR" },
  { id: "Card", icon: "fa-credit-card", label: "Card" },
];
const TAG = "Counter bill";
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
// a freshly made invoice has no balance / status yet: fill them in so the viewer and the panel agree
const norm = (inv) => {
  const total = num(inv.totalAmount), paid = num(inv.paidAmount);
  return { ...inv, balance: inv.balance ?? round2(total - paid), displayStatus: inv.displayStatus || (paid >= total ? "paid" : paid > 0 ? "partial" : "unpaid") };
};
const uid = () => Math.random().toString(36).slice(2);

const waNumber = (raw) => {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length === 10) return `91${d}`;
  return d.length >= 11 ? d : "";
};

const Counter = () => {
  const { API_URL, items: catalogue, companyList, invoices, loadAllData } = useContext(Context);

  const [companyId, setCompanyId] = useState("");
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("all");
  const [cart, setCart] = useState([]);
  const [table, setTable] = useState("");
  const [custName, setCustName] = useState("");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState("Cash");
  const [tendered, setTendered] = useState("");
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(false);              // phone: the bill panel slides up
  const [custom, setCustom] = useState({ name: "", price: "", gstRate: "5" });
  const [customOpen, setCustomOpen] = useState(false);

  const [bill, setBill] = useState(null);                 // the invoice just made (or reopened)
  const [token, setToken] = useState("");
  const [viewing, setViewing] = useState(false);

  const company = useMemo(() => companyList.find((c) => c._id === companyId) || companyList[0], [companyList, companyId]);
  useEffect(() => { if (!companyId && companyList[0]) setCompanyId(companyList[0]._id); }, [companyList, companyId]);

  // ----- items -----
  const cats = useMemo(() => [...new Set(catalogue.map((i) => i.category).filter(Boolean))].sort(), [catalogue]);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalogue
      .filter((i) => i.name && (cat === "all" || i.category === cat) && (!q || i.name.toLowerCase().includes(q) || (i.category || "").toLowerCase().includes(q)))
      .slice(0, 300);
  }, [catalogue, search, cat]);

  const qtyOf = (itemId) => cart.find((l) => l.itemId === itemId)?.qty || 0;

  const add = (it) => setCart((c) => {
    const at = c.findIndex((l) => l.itemId === it._id);
    if (at >= 0) return c.map((l, i) => (i === at ? { ...l, qty: l.qty + 1 } : l));
    return [...c, { key: uid(), itemId: it._id, name: it.name, price: num(it.price), gstRate: num(it.gstRate), unit: it.unit || "", hsnCode: it.hsnCode || "", qty: 1 }];
  });
  const step = (key, d) => setCart((c) => c.flatMap((l) => (l.key !== key ? [l] : l.qty + d <= 0 ? [] : [{ ...l, qty: l.qty + d }])));
  const setQty = (key, v) => setCart((c) => c.map((l) => (l.key === key ? { ...l, qty: Math.max(1, Math.floor(num(v)) || 1) } : l)));
  const remove = (key) => setCart((c) => c.filter((l) => l.key !== key));

  const addCustom = (e) => {
    e.preventDefault();
    if (!custom.name.trim() || !(num(custom.price) >= 0) || custom.price === "") return toast.error("Enter a name and a price");
    setCart((c) => [...c, { key: uid(), itemId: "", name: custom.name.trim(), price: num(custom.price), gstRate: num(custom.gstRate), unit: "", hsnCode: "", qty: 1 }]);
    setCustom({ name: "", price: "", gstRate: custom.gstRate });
    setCustomOpen(false);
  };

  // ----- totals (the server recalculates; this is just what the counter shows) -----
  const totals = useMemo(() => {
    let taxable = 0, tax = 0;
    cart.forEach((l) => { const t = l.qty * l.price; taxable += t; tax += (t * l.gstRate) / 100; });
    taxable = round2(taxable); tax = round2(tax);
    return { taxable, tax, total: round2(taxable + tax), count: cart.reduce((s, l) => s + l.qty, 0) };
  }, [cart]);

  const change = method === "Cash" && tendered !== "" ? round2(num(tendered) - totals.total) : 0;

  // ----- place the bill -----
  const place = async () => {
    if (!company) return toast.error("Add a company first (Manage → Company)");
    if (!cart.length) return toast.error("Tap an item to start a bill");
    if (method === "Cash" && tendered !== "" && num(tendered) < totals.total) return toast.error("Cash received is less than the bill");
    setBusy(true);
    try {
      const { data } = await axios.post(`${API_URL}/invoice/create`, {
        customer: { name: custName.trim() || "Walk-in customer", phone: phone.trim() },
        company: {
          _id: company._id, compnayName: company.compnayName, companyGST: company.companyGST, companyAddress: company.companyAddress,
          companyCity: company.companyCity, companyMobileNo: company.companyMobileNo, companyEmail: company.companyEmail, companyProfile: company.companyProfile,
        },
        items: cart.map((l) => ({ name: l.name, price: l.price, quantity: l.qty, gstRate: l.gstRate, unit: l.unit, hsnCode: l.hsnCode, discount: 0 })),
        additionalCharges: 0,
        date: todayISO(),
        Remark: `${TAG}${table.trim() ? ` · ${table.trim()}` : ""}`,
        Receipt: method,
        amountReceived: method === "UPI" ? 0 : totals.total,   // UPI is marked received once the money shows up
      }, authHeaders());
      (data.stockWarnings || []).forEach((w) => toast.warn(w));
      const made = norm(data.invoice);
      setBill(made);
      openShare(made);
      setSheet(false);
      setCart([]); setTable(""); setCustName(""); setPhone(""); setTendered("");
      loadAllData();
    } catch (err) {
      if (!isPlanError(err)) toast.error(apiError(err, "Could not create the bill"));
    } finally {
      setBusy(false);
    }
  };

  const openShare = async (inv) => {
    setToken("");
    try {
      const { data } = await axios.post(`${API_URL}/invoice/share/${inv._id}`, {}, authHeaders());
      setToken(data.token);
    } catch { /* the bill still works without a link */ }
  };

  const reopen = (inv) => { setBill(norm(inv)); setPhone(""); openShare(inv); };

  const received = async () => {
    setBusy(true);
    try {
      const owed = round2(num(bill.totalAmount) - num(bill.paidAmount));
      const { data } = await axios.post(`${API_URL}/invoice/payment/${bill._id}`, { amount: owed, method: "UPI", note: "Counter QR" }, authHeaders());
      setBill(norm({ ...data.invoice, displayStatus: undefined, balance: undefined }));
      toast.success("Payment received");
      loadAllData();
    } catch (err) {
      toast.error(apiError(err, "Could not record the payment"));
    } finally {
      setBusy(false);
    }
  };

  // ----- today at the counter -----
  const today = useMemo(() => {
    const day = todayISO();
    const rows = invoices
      .filter((i) => String(i.Remark || "").startsWith(TAG) && i.status !== "cancelled" && new Date(i.date || i.createdAt).toISOString().slice(0, 10) === day)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return {
      rows,
      sales: rows.reduce((s, i) => s + num(i.totalAmount), 0),
      paid: rows.reduce((s, i) => s + num(i.paidAmount), 0),
      due: rows.reduce((s, i) => s + num(i.balance), 0),
    };
  }, [invoices]);

  // ----- the bill panel (shared by both layouts) -----
  const panel = (
    <>
      <div className="ct-tablerow">
        <input className="ac-input" placeholder="Table / token" value={table} onChange={(e) => setTable(e.target.value)} maxLength={20} />
        <input className="ac-input" inputMode="tel" placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={15} />
      </div>
      <input className="ac-input" placeholder="Customer name (optional)" value={custName} onChange={(e) => setCustName(e.target.value)} maxLength={60} />

      <div className="ct-lines">
        {cart.length === 0 && <div className="ct-empty"><i className="fa-solid fa-hand-pointer" /> Tap items to add them</div>}
        {cart.map((l) => (
          <div className="ct-line" key={l.key}>
            <div className="ct-line-name"><b>{l.name}</b><small>{formatINR(l.price)}{l.gstRate ? ` + ${l.gstRate}% GST` : ""}</small></div>
            <div className="ct-stepper">
              <button type="button" onClick={() => step(l.key, -1)} aria-label={`Less ${l.name}`}><i className="fa-solid fa-minus" /></button>
              <input inputMode="numeric" value={l.qty} onChange={(e) => setQty(l.key, e.target.value)} aria-label={`Quantity of ${l.name}`} />
              <button type="button" onClick={() => step(l.key, 1)} aria-label={`More ${l.name}`}><i className="fa-solid fa-plus" /></button>
            </div>
            <b className="ct-line-amt">{formatINR(l.qty * l.price * (1 + l.gstRate / 100))}</b>
            <button type="button" className="ct-x" onClick={() => remove(l.key)} aria-label={`Remove ${l.name}`}><i className="fa-solid fa-xmark" /></button>
          </div>
        ))}
      </div>

      <div className="ct-sums">
        <div><span>Subtotal</span><span>{formatINR(totals.taxable)}</span></div>
        <div><span>GST</span><span>{formatINR(totals.tax)}</span></div>
        <div className="ct-grand"><span>Total</span><span>{formatINR(totals.total)}</span></div>
      </div>

      <div className="ct-methods" role="radiogroup" aria-label="Payment">
        {METHODS.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={method === m.id} className={method === m.id ? "on" : ""} onClick={() => setMethod(m.id)}>
            <i className={`fa-solid ${m.icon}`} /> {m.label}
          </button>
        ))}
      </div>
      {method === "Cash" && (
        <div className="ct-cash">
          <input className="ac-input" inputMode="decimal" placeholder="Cash received (optional)" value={tendered} onChange={(e) => setTendered(e.target.value.replace(/[^\d.]/g, ""))} />
          {tendered !== "" && change >= 0 && <span className="ct-change">Change <b>{formatINR(change)}</b></span>}
        </div>
      )}
      {method === "UPI" && <p className="ct-hint"><i className="fa-solid fa-circle-info" /> A QR code for {formatINR(totals.total)} appears on the next screen.</p>}

      <button type="button" className="ac-btn ac-btn-primary ct-place" onClick={place} disabled={busy || !cart.length}>
        {busy ? "Making bill…" : <><i className="fa-solid fa-receipt" /> Make bill · {formatINR(totals.total)}</>}
      </button>
    </>
  );

  return (
    <div className="ct">
      <div className="ac-page-head">
        <div>
          <h1>Counter billing</h1>
          <p>Tap items, take payment, and send the bill to the customer's phone. Every bill is a proper GST invoice.</p>
        </div>
        {companyList.length > 1 && (
          <select className="ac-select ct-company" value={company?._id || ""} onChange={(e) => setCompanyId(e.target.value)} aria-label="Billing as">
            {companyList.map((c) => <option key={c._id} value={c._id}>{c.compnayName}</option>)}
          </select>
        )}
      </div>

      {!companyList.length && (
        <div className="ac-card ct-nocompany">
          <i className="fa-solid fa-building" />
          <div><b>Add your business first</b><p>Counter bills need a company (name, GST, UPI ID). It takes a minute.</p></div>
          <Link className="ac-btn ac-btn-primary" to="/503/company">Add company</Link>
        </div>
      )}

      <div className="ct-stats">
        <div className="ac-card"><span>Bills today</span><b>{today.rows.length}</b></div>
        <div className="ac-card"><span>Sales today</span><b>{formatINRWhole(today.sales)}</b></div>
        <div className="ac-card"><span>Collected</span><b className="ct-green">{formatINRWhole(today.paid)}</b></div>
        <div className="ac-card"><span>Waiting for payment</span><b className={today.due > 0 ? "ct-red" : ""}>{formatINRWhole(today.due)}</b></div>
      </div>

      <div className="ct-layout">
        <section className="ct-menu" aria-label="Items">
          <div className="ct-tools">
            <div className="ac-search">
              <i className="fa-solid fa-magnifying-glass" />
              <input className="ac-input" placeholder="Search items" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <button type="button" className="ac-btn ac-btn-ghost" onClick={() => setCustomOpen(true)}><i className="fa-solid fa-plus" /> Custom item</button>
          </div>

          {cats.length > 0 && (
            <div className="ct-cats" role="tablist">
              {["all", ...cats].map((c) => (
                <button key={c} type="button" role="tab" aria-selected={cat === c} className={cat === c ? "on" : ""} onClick={() => setCat(c)}>{c === "all" ? "All" : c}</button>
              ))}
            </div>
          )}

          {catalogue.length === 0 ? (
            <div className="ac-card ct-nocompany">
              <i className="fa-solid fa-box" />
              <div><b>No items yet</b><p>Add what you sell (name, price, GST) and it shows up here as tap-to-bill tiles. Or use “Custom item”.</p></div>
              <Link className="ac-btn ac-btn-primary" to="/503/item">Add items</Link>
            </div>
          ) : (
            <div className="ct-grid">
              {shown.map((it) => {
                const q = qtyOf(it._id);
                return (
                  <button key={it._id} type="button" className={`ct-tile ${q ? "has" : ""}`} onClick={() => add(it)}>
                    <b>{it.name}</b>
                    <span>{formatINR(it.price)}</span>
                    {q > 0 && <em>{q}</em>}
                  </button>
                );
              })}
              {shown.length === 0 && <p className="ct-none">No item matches “{search}”.</p>}
            </div>
          )}

          <h3 className="ct-sub">Today's counter bills</h3>
          {today.rows.length === 0 ? <p className="ct-none">No bills yet today.</p> : (
            <div className="ct-recent">
              {today.rows.slice(0, 30).map((i) => (
                <button type="button" key={i._id} className="ct-bill" onClick={() => reopen(i)}>
                  <div><b>{i.invoiceNumber}</b><small>{new Date(i.createdAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })} · {String(i.Remark).replace(`${TAG}`, "").replace(/^ · /, "") || i.customer?.name}</small></div>
                  <b>{formatINR(i.totalAmount)}</b>
                  <StatusBadge status={i.displayStatus} />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* computers: the bill sits beside the items */}
        <aside className="ct-side ac-card" aria-label="Current bill">
          <h3 className="ct-sub first">Current bill</h3>
          {panel}
        </aside>
      </div>

      {/* phones: a bar at the bottom opens the bill as a sheet */}
      {cart.length > 0 && (
        <button type="button" className="ct-bar" onClick={() => setSheet(true)}>
          <span><i className="fa-solid fa-basket-shopping" /> {totals.count} item{totals.count === 1 ? "" : "s"}</span>
          <b>View bill · {formatINR(totals.total)}</b>
        </button>
      )}
      <Modal open={sheet} onClose={() => setSheet(false)} title="Current bill" width={560}>
        <div className="ct-sheet">{panel}</div>
      </Modal>

      <Modal
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        title="Custom item"
        width={420}
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setCustomOpen(false)}>Cancel</button><button className="ac-btn ac-btn-primary" form="ct-custom" type="submit">Add to bill</button></>}
      >
        <form id="ct-custom" onSubmit={addCustom} className="ct-customform">
          <div className="ac-field"><label htmlFor="cu-n">Name</label><input id="cu-n" className="ac-input" autoFocus value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} placeholder="e.g. Chicken seekh kebab" /></div>
          <div className="ac-form-grid">
            <div className="ac-field"><label htmlFor="cu-p">Price (₹)</label><input id="cu-p" className="ac-input" inputMode="decimal" value={custom.price} onChange={(e) => setCustom({ ...custom, price: e.target.value.replace(/[^\d.]/g, "") })} placeholder="0" /></div>
            <div className="ac-field"><label htmlFor="cu-g">GST %</label>
              <select id="cu-g" className="ac-select" value={custom.gstRate} onChange={(e) => setCustom({ ...custom, gstRate: e.target.value })}>
                {[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}%</option>)}
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <BillDone
        bill={bill}
        token={token}
        company={companyList.find((c) => c._id === bill?.company?.companyId)}
        phone={phone}
        setPhone={setPhone}
        busy={busy}
        onReceived={received}
        onView={() => setViewing(true)}
        onClose={() => setBill(null)}
      />
      <InvoiceViewer
        open={viewing && !!bill}
        doc={bill ? fromInvoice(bill) : null}
        onClose={() => setViewing(false)}
        onDownload={() => downloadPDF(axios, `${API_URL}/invoice/get/invoicepdf/${bill._id}`, `Invoice-${String(bill.invoiceNumber).replace(/\//g, "-")}.pdf`).catch((e) => toast.error(apiError(e, "Download failed")))}
      />
    </div>
  );
};

/** After "Make bill": collect the UPI payment, then hand the bill to the customer's phone. */
const BillDone = ({ bill, token, company, phone, setPhone, busy, onReceived, onView, onClose }) => {
  const { API_URL } = useContext(Context);
  const owed = bill ? round2(num(bill.totalAmount) - num(bill.paidAmount)) : 0;
  const upiId = UPI_RE.test(company?.upiId || "") ? company.upiId : "";
  const payQr = useQr(bill && owed > 0 && upiId ? upiLink({ upiId, name: company.bankAccountName || company.compnayName, amount: owed, note: bill.invoiceNumber }) : "", 280);
  const link = token ? `${window.location.origin}/d/${token}` : "";
  const linkQr = useQr(link, 220);

  if (!bill) return null;
  const to = waNumber(phone || bill.customer?.phone);
  const msg = `Thank you for visiting ${bill.company?.name || ""}!\nYour bill ${bill.invoiceNumber} for ${formatINR(bill.totalAmount)}${link ? `:\n${link}` : ""}`;
  const paid = owed <= 0;

  const copy = async () => { try { await navigator.clipboard.writeText(link); toast.success("Link copied"); } catch { toast.error("Copy failed"); } };
  const share = async () => { try { await navigator.share({ title: `Bill ${bill.invoiceNumber}`, text: msg, url: link }); } catch { /* cancelled */ } };

  return (
    <Modal open onClose={onClose} title={`Bill ${bill.invoiceNumber}`} width={480}
      footer={<><button className="ac-btn ac-btn-ghost" onClick={onView}><i className="fa-solid fa-print" /> View / print</button><button className="ac-btn ac-btn-primary" onClick={onClose}><i className="fa-solid fa-plus" /> New bill</button></>}>
      <div className="ct-done">
        <div className={`ct-total ${paid ? "paid" : "due"}`}>
          <span>{paid ? <><i className="fa-solid fa-circle-check" /> Paid</> : "To collect"}</span>
          <b>{formatINR(paid ? bill.totalAmount : owed)}</b>
        </div>

        {!paid && (
          <div className="ct-payqr">
            {payQr ? (
              <>
                <img src={payQr} alt={`UPI QR to pay ${formatINR(owed)}`} />
                <b>Customer scans with any UPI app</b>
                <small>{upiId}</small>
              </>
            ) : (
              <p className="ct-hint"><i className="fa-solid fa-circle-info" /> No UPI ID saved for this company, so there is no payment QR. <Link to="/503/company">Add it in Company</Link>.</p>
            )}
            <button type="button" className="ac-btn ac-btn-primary" onClick={onReceived} disabled={busy}><i className="fa-solid fa-check" /> {busy ? "Saving…" : "Payment received"}</button>
          </div>
        )}

        <div className="ct-send">
          <h4><i className="fa-solid fa-mobile-screen-button" /> Send the bill to the customer's phone</h4>
          <div className="ct-send-body">
            {linkQr ? <img src={linkQr} alt="QR code that opens the bill" /> : <div className="ct-qr-wait">Preparing link…</div>}
            <div className="ct-send-side">
              <p>Customer opens their camera and scans this to get the bill, with the pay option if anything is due.</p>
              <input className="ac-input" inputMode="tel" placeholder="Or phone number to send to" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={15} />
              <div className="ct-send-btns">
                <a className={`ac-btn ac-btn-ghost ${to && link ? "" : "off"}`} href={to && link ? `https://wa.me/${to}?text=${encodeURIComponent(msg)}` : undefined} target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-whatsapp" /> WhatsApp</a>
                <a className={`ac-btn ac-btn-ghost ${to && link ? "" : "off"}`} href={to && link ? `sms:${to}?&body=${encodeURIComponent(msg)}` : undefined}><i className="fa-solid fa-comment-sms" /> SMS</a>
                <button type="button" className="ac-btn ac-btn-ghost" onClick={copy} disabled={!link}><i className="fa-regular fa-copy" /> Copy</button>
                {typeof navigator !== "undefined" && navigator.share && <button type="button" className="ac-btn ac-btn-ghost" onClick={share} disabled={!link}><i className="fa-solid fa-share-nodes" /> Share</button>}
              </div>
            </div>
          </div>
        </div>
        <a className="ct-pdf" href={`${API_URL}/invoice/get/invoicepdf/${bill._id}`} onClick={(e) => { e.preventDefault(); downloadPDF(axios, `${API_URL}/invoice/get/invoicepdf/${bill._id}`, `Invoice-${String(bill.invoiceNumber).replace(/\//g, "-")}.pdf`).catch((er) => toast.error(apiError(er, "Download failed"))); }}><i className="fa-solid fa-download" /> Download PDF</a>
      </div>
    </Modal>
  );
};

export default Counter;

import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./Counter.css";
import "./CounterPlus.css";
import { Context } from "../../context/Context";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import CounterReport from "./CounterReport";
import InvoiceViewer, { fromInvoice } from "../components/InvoiceViewer";
import { apiError, authHeaders, downloadPDF, formatINR, formatINRWhole, todayISO } from "../../utils/format";
import { UPI_RE, upiLink, useQr } from "../../utils/upi";
import { isPlanError } from "../../utils/planBus";
import { changeFor, counterTotals, makeHeld, num, paymentPlan, popularFrom, round2 } from "../../utils/counterMath";
import { getPaper, printHTML, receiptHTML, setPaper } from "../../utils/receipt";
import PosSettings from "./PosSettings";
import { getPos, usePos } from "../../utils/posSettings";
import { onPrinter, printerState, reconnect } from "../../utils/posPrinter";
import { printBill } from "../../utils/posPrint";
import { beep, createScanReader } from "../../utils/scanner";

/*
 * Counter billing: for a business that bills all day (restaurant, kebab stall, shop, mall counter).
 * Tap items -> take payment (cash / card / UPI QR, or a mix of them) -> the bill goes to the customer's phone
 * (they scan a QR, or you send it on WhatsApp / SMS) or comes out on a till printer. Every bill is a normal GST invoice.
 *
 *   discount (₹ or %) and a service / packing charge      hold a bill and serve the next customer
 *   split payment: some cash, some card, the rest by UPI  popular items from your own sales
 *   day report (cash register close)                      till receipts (80 mm / 58 mm) and keyboard shortcuts
 */

const METHODS = [
  { id: "Cash", icon: "fa-money-bill-wave", label: "Cash" },
  { id: "UPI", icon: "fa-qrcode", label: "UPI QR" },
  { id: "Card", icon: "fa-credit-card", label: "Card" },
  { id: "Split", icon: "fa-shuffle", label: "Split" },
];
const TAG = "Counter bill";
const POPULAR = "__popular";
const MAX_HELD = 12;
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
const digits = (v) => v.replace(/[^\d.]/g, "");

/** Print a bill the way this device is set up: straight to a thermal printer, or through the print window. */
const printNow = async (bill) => {
  try { await printBill(bill); }
  catch (e) {
    toast.error(`${e.message || "Printing failed."} Using the print window instead.`);
    try { await printHTML(receiptHTML(bill, { width: getPaper() })); } catch { toast.error("Could not open the print window"); }
  }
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
  const [splitCash, setSplitCash] = useState("");
  const [splitCard, setSplitCard] = useState("");
  const [discount, setDiscount] = useState({ mode: "amount", value: "" });
  const [charge, setCharge] = useState("");
  const [adjust, setAdjust] = useState(false);            // the discount / charge fields are open
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(false);              // phone: the bill panel slides up
  const [custom, setCustom] = useState({ name: "", price: "", gstRate: "5" });
  const [customOpen, setCustomOpen] = useState(false);
  const [held, setHeld] = useState([]);                   // bills put on hold
  const [reportOpen, setReportOpen] = useState(false);
  const [posOpen, setPosOpen] = useState(false);          // the POS devices settings
  const [cardRef, setCardRef] = useState("");             // approval code from the card machine
  const pos = usePos();
  const [printer, setPrinter] = useState(printerState());
  const [popular, setPopular] = useState([]);             // [{ name, qty }] what sells most

  const [bill, setBill] = useState(null);                 // the invoice just made (or reopened)
  const [token, setToken] = useState("");
  const [viewing, setViewing] = useState(false);
  const searchRef = useRef(null);

  const company = useMemo(() => companyList.find((c) => c._id === companyId) || companyList[0], [companyList, companyId]);
  useEffect(() => { if (!companyId && companyList[0]) setCompanyId(companyList[0]._id); }, [companyList, companyId]);

  // ----- bills on hold are remembered on this device, for each business -----
  const heldKey = `bw-counter-held:${company?._id || "none"}`;
  useEffect(() => {
    try { setHeld(JSON.parse(localStorage.getItem(heldKey) || "[]")); } catch { setHeld([]); }
  }, [heldKey]);
  const saveHeld = useCallback((next) => {
    setHeld(next);
    try { localStorage.setItem(heldKey, JSON.stringify(next)); } catch { /* private mode: held bills just will not survive a reload */ }
  }, [heldKey]);

  // ----- what sells most (from the server; from the bills on this device if the server is older) -----
  useEffect(() => {
    let alive = true;
    axios.get(`${API_URL}/invoice/counter/popular`, authHeaders())
      .then(({ data }) => alive && setPopular(data.items || []))
      .catch(() => {
        if (!alive) return;
        const since = Date.now() - 30 * 86400000;
        setPopular(popularFrom((invoices || []).filter((i) => String(i.Remark || "").startsWith(TAG) && new Date(i.createdAt).getTime() >= since), 12));
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [API_URL, invoices?.length]);

  const rank = useMemo(() => new Map(popular.map((p, i) => [p.name.toLowerCase(), i])), [popular]);

  // ----- items -----
  const cats = useMemo(() => [...new Set(catalogue.map((i) => i.category).filter(Boolean))].sort(), [catalogue]);
  const popularItems = useMemo(
    () => catalogue.filter((i) => i.name && rank.has(i.name.toLowerCase())).sort((a, b) => rank.get(a.name.toLowerCase()) - rank.get(b.name.toLowerCase())),
    [catalogue, rank]
  );
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = cat === POPULAR ? popularItems : catalogue.filter((i) => cat === "all" || i.category === cat);
    return base.filter((i) => i.name && (!q || i.name.toLowerCase().includes(q) || (i.category || "").toLowerCase().includes(q))).slice(0, 300);
  }, [catalogue, popularItems, search, cat]);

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

  // Enter in the search box adds the first match and clears the box (quick for keyboards)
  const searchEnter = (e) => {
    if (e.key !== "Enter" || !shown.length) return;
    e.preventDefault();
    add(shown[0]);
    setSearch("");
  };

  // ----- totals (the server recalculates; these follow it to the paisa) -----
  const totals = useMemo(() => counterTotals(cart, discount, charge), [cart, discount, charge]);
  const plan = useMemo(() => paymentPlan(method, totals.total, { cash: splitCash, card: splitCard, tendered }), [method, totals.total, splitCash, splitCard, tendered]);
  const change = method === "Cash" ? changeFor(totals.total, tendered) : 0;
  const splitOver = method === "Split" && round2(num(splitCash) + num(splitCard)) > totals.total;

  const resetBill = () => {
    setCart([]); setTable(""); setCustName(""); setPhone(""); setTendered(""); setCardRef("");
    setDiscount({ mode: "amount", value: "" }); setCharge(""); setAdjust(false); setSplitCash(""); setSplitCard("");
  };

  // ----- hold a bill and come back to it -----
  const snapshot = () => ({ cart, table, custName, phone, discount, charge, method, splitCash, splitCard });
  const hold = () => {
    if (!cart.length) return toast.info("Add something to the bill first");
    if (held.length >= MAX_HELD) return toast.error(`You can hold up to ${MAX_HELD} bills`);
    saveHeld([...held, makeHeld(snapshot(), totals)]);
    resetBill(); setSheet(false);
    toast.success("Bill put on hold");
  };
  const resume = (id) => {
    const h = held.find((x) => x.id === id);
    if (!h) return;
    // whatever is on the screen goes on hold in its place, so nothing is lost
    const rest = held.filter((x) => x.id !== id);
    saveHeld(cart.length ? [...rest, makeHeld(snapshot(), totals)] : rest);
    setCart(h.cart); setTable(h.table || ""); setCustName(h.custName || ""); setPhone(h.phone || "");
    setDiscount(h.discount || { mode: "amount", value: "" }); setCharge(h.charge || ""); setMethod(h.method || "Cash");
    setAdjust(!!(h.discount?.value || h.charge)); setTendered(""); setSplitCash(h.splitCash || ""); setSplitCard(h.splitCard || "");
  };
  const dropHeld = (id) => saveHeld(held.filter((x) => x.id !== id));

  // ----- place the bill -----
  const place = async () => {
    if (!company) return toast.error("Add a company first (Manage → Company)");
    if (!cart.length) return toast.error("Tap an item to start a bill");
    if (method === "Cash" && tendered !== "" && num(tendered) < totals.total) return toast.error("Cash received is less than the bill");
    if (splitOver) return toast.error("Cash and card add up to more than the bill");
    setBusy(true);
    try {
      const label = method === "Split" ? (plan.payments.map((p) => p.method).concat(plan.toQr > 0 ? ["UPI"] : []).join(" + ") || "UPI") : plan.label;
      const { data } = await axios.post(`${API_URL}/invoice/create`, {
        customer: { name: custName.trim() || "Walk-in customer", phone: phone.trim() },
        company: {
          _id: company._id, compnayName: company.compnayName, companyGST: company.companyGST, companyAddress: company.companyAddress,
          companyCity: company.companyCity, companyMobileNo: company.companyMobileNo, companyEmail: company.companyEmail, companyProfile: company.companyProfile,
        },
        items: cart.map((l, i) => ({ name: l.name, price: l.price, quantity: l.qty, gstRate: l.gstRate, unit: l.unit, hsnCode: l.hsnCode, discount: totals.perLine[i] })),
        additionalCharges: totals.charge,
        date: todayISO(),
        Remark: `${TAG}${table.trim() ? ` · ${table.trim()}` : ""}`,
        Receipt: label,
        payments: plan.payments.map((p) => (p.method === "Card" && cardRef.trim()
          ? { ...p, note: `Card machine${pos.card.machine.trim() ? ` (${pos.card.machine.trim()})` : ""} · ${cardRef.trim()}` }
          : p)),                                      // one or more payments taken now (a newer server records each one)
        amountReceived: plan.received,                // an older server records just this total
      }, authHeaders());
      (data.stockWarnings || []).forEach((w) => toast.warn(w));
      const made = norm(data.invoice);
      setBill(made);
      openShare(made);
      if (pos.printer.auto) printNow(made);
      setSheet(false);
      resetBill();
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

  // ----- keyboard: F2 search, F4 hold, F9 make the bill -----
  const keys = useRef({});
  keys.current = { place, hold, busy, cart };
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "F2") { e.preventDefault(); searchRef.current?.focus(); searchRef.current?.select(); }
      else if (e.key === "F4") { e.preventDefault(); keys.current.hold(); }
      else if (e.key === "F9") { e.preventDefault(); if (!keys.current.busy && keys.current.cart.length) keys.current.place(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ----- POS devices: connect to the saved printer again, and watch it connect and drop -----
  useEffect(() => onPrinter(setPrinter), []);
  useEffect(() => {
    const p = getPos().printer;
    if (p.mode === "direct" && (p.link === "usb" || p.link === "serial")) reconnect(p.link, p.baud);
  }, []);

  // ----- a barcode scanner types the code very fast and presses Enter: add the item that has that barcode -----
  const scanRef = useRef({});
  scanRef.current = { catalogue, add, pos };
  useEffect(() => {
    const reader = createScanReader((code) => {
      const { catalogue: list, add: addItem, pos: p } = scanRef.current;
      const it = list.find((i) => String(i.barcode || "").trim() === code);
      if (it) { addItem(it); toast.success(`${it.name} added`, { autoClose: 1200 }); if (p.scanner.beep) beep(true); }
      else { toast.warn(`No item has the barcode ${code}. Add it on the item (Items, then Barcode).`); if (p.scanner.beep) beep(false); }
      setSearch((s) => (s.endsWith(code) ? s.slice(0, -code.length) : s));        // the code was also typed into the search box: take it out
    });
    const onKey = (e) => {
      if (!scanRef.current.pos.scanner.on || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target, tag = t?.tagName;
      const inField = (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || t?.isContentEditable) && t !== searchRef.current;
      if (inField || document.querySelector(".ac-modal-backdrop")) { reader.reset(); return; }   // someone is filling in a box, or a window is open
      if (reader.feed(e.key)) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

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
      {held.length > 0 && (
        <div className="ct-held" aria-label="Bills on hold">
          <span><i className="fa-solid fa-pause" /> On hold</span>
          {held.map((h) => (
            <div className="ct-held-chip" key={h.id}>
              <button type="button" onClick={() => resume(h.id)} title="Bring this bill back">
                <b>{h.table || h.custName || `Bill ${new Date(h.at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`}</b><small>{h.count} item{h.count === 1 ? "" : "s"} · {formatINR(h.total)}</small>
              </button>
              <button type="button" className="ct-held-x" onClick={() => dropHeld(h.id)} aria-label="Discard this held bill"><i className="fa-solid fa-xmark" /></button>
            </div>
          ))}
        </div>
      )}

      <div className="ct-tablerow">
        <input className="ac-input" placeholder="Table / token" value={table} onChange={(e) => setTable(e.target.value)} maxLength={20} />
        <input className="ac-input" inputMode="tel" placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={15} />
      </div>
      <input className="ac-input" placeholder="Customer name (optional)" value={custName} onChange={(e) => setCustName(e.target.value)} maxLength={60} />

      <div className="ct-lines">
        {cart.length === 0 && <div className="ct-empty"><i className="fa-solid fa-hand-pointer" /> Tap items to add them</div>}
        {cart.map((l, i) => (
          <div className="ct-line" key={l.key}>
            <div className="ct-line-name"><b>{l.name}</b><small>{formatINR(l.price)}{l.gstRate ? ` + ${l.gstRate}% GST` : ""}{totals.perLine[i] > 0 ? ` · off ${formatINR(totals.perLine[i])}` : ""}</small></div>
            <div className="ct-stepper">
              <button type="button" onClick={() => step(l.key, -1)} aria-label={`Less ${l.name}`}><i className="fa-solid fa-minus" /></button>
              <input inputMode="numeric" value={l.qty} onChange={(e) => setQty(l.key, e.target.value)} aria-label={`Quantity of ${l.name}`} />
              <button type="button" onClick={() => step(l.key, 1)} aria-label={`More ${l.name}`}><i className="fa-solid fa-plus" /></button>
            </div>
            <b className="ct-line-amt">{formatINR(totals.lines[i].total)}</b>
            <button type="button" className="ct-x" onClick={() => remove(l.key)} aria-label={`Remove ${l.name}`}><i className="fa-solid fa-xmark" /></button>
          </div>
        ))}
      </div>

      {cart.length > 0 && (
        <div className="ct-adjust">
          <button type="button" className="ct-adjust-toggle" onClick={() => setAdjust((v) => !v)} aria-expanded={adjust}>
            <i className={`fa-solid ${adjust ? "fa-chevron-up" : "fa-tags"}`} /> {adjust ? "Hide discount and charge" : totals.discount > 0 || totals.charge > 0 ? "Edit discount and charge" : "Add discount or charge"}
          </button>
          {adjust && (
            <div className="ct-adjust-body">
              <div className="ct-adjrow">
                <label htmlFor="ct-disc">Discount</label>
                <div className="ct-seg" role="radiogroup" aria-label="Discount type">
                  <button type="button" role="radio" aria-checked={discount.mode === "amount"} className={discount.mode === "amount" ? "on" : ""} onClick={() => setDiscount({ ...discount, mode: "amount" })}>₹</button>
                  <button type="button" role="radio" aria-checked={discount.mode === "percent"} className={discount.mode === "percent" ? "on" : ""} onClick={() => setDiscount({ ...discount, mode: "percent" })}>%</button>
                </div>
                <input id="ct-disc" className="ac-input" inputMode="decimal" placeholder="0" value={discount.value} onChange={(e) => setDiscount({ ...discount, value: digits(e.target.value) })} />
              </div>
              <div className="ct-adjrow single">
                <label htmlFor="ct-chg">Service / packing charge ₹</label>
                <input id="ct-chg" className="ac-input" inputMode="decimal" placeholder="0" value={charge} onChange={(e) => setCharge(digits(e.target.value))} />
              </div>
              <small className="ct-mut">The discount comes off before GST. The charge is added after it.</small>
            </div>
          )}
        </div>
      )}

      <div className="ct-sums">
        {totals.discount > 0 && <div><span>Items</span><span>{formatINR(totals.gross)}</span></div>}
        {totals.discount > 0 && <div className="ct-off"><span>Discount</span><span>−{formatINR(totals.discount)}</span></div>}
        <div><span>{totals.discount > 0 ? "After discount" : "Subtotal"}</span><span>{formatINR(totals.taxable)}</span></div>
        <div><span>GST</span><span>{formatINR(totals.tax)}</span></div>
        {totals.charge > 0 && <div><span>Charge</span><span>{formatINR(totals.charge)}</span></div>}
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
          <input className="ac-input" inputMode="decimal" placeholder="Cash received (optional)" value={tendered} onChange={(e) => setTendered(digits(e.target.value))} />
          {tendered !== "" && change >= 0 && <span className="ct-change">Change <b>{formatINR(change)}</b></span>}
        </div>
      )}
      {method === "UPI" && <p className="ct-hint"><i className="fa-solid fa-circle-info" /> A QR code for {formatINR(totals.total)} appears on the next screen.</p>}
      {method === "Split" && (
        <div className="ct-split">
          <div className="ct-splitrow"><label htmlFor="ct-sc"><i className="fa-solid fa-money-bill-wave" /> Cash</label><input id="ct-sc" className="ac-input" inputMode="decimal" placeholder="0" value={splitCash} onChange={(e) => setSplitCash(digits(e.target.value))} /></div>
          <div className="ct-splitrow"><label htmlFor="ct-sk"><i className="fa-solid fa-credit-card" /> Card</label><input id="ct-sk" className="ac-input" inputMode="decimal" placeholder="0" value={splitCard} onChange={(e) => setSplitCard(digits(e.target.value))} /></div>
          <p className={`ct-hint ${splitOver ? "bad" : ""}`}>
            {splitOver ? <><i className="fa-solid fa-triangle-exclamation" /> Cash and card are more than the bill.</>
              : plan.toQr > 0 ? <><i className="fa-solid fa-qrcode" /> The rest, <b>{formatINR(plan.toQr)}</b>, is paid by UPI QR on the next screen.</>
              : cart.length ? <><i className="fa-solid fa-circle-check" /> The whole bill is covered.</> : "Enter what the customer pays in cash and by card."}
          </p>
        </div>
      )}

      {pos.card.askRef && (method === "Card" || (method === "Split" && num(splitCard) > 0)) && (
        <div className="ct-cardref">
          <label htmlFor="ct-cref"><i className="fa-solid fa-credit-card" /> Card machine approval code</label>
          <input id="ct-cref" className="ac-input" value={cardRef} onChange={(e) => setCardRef(e.target.value.slice(0, 40))} placeholder="From the machine's slip (optional)" autoComplete="off" />
        </div>
      )}

      <div className="ct-actions">
        <button type="button" className="ac-btn ac-btn-ghost ct-hold" onClick={hold} disabled={busy || !cart.length} title="Put this bill on hold (F4)"><i className="fa-solid fa-pause" /> Hold</button>
        <button type="button" className="ac-btn ac-btn-primary ct-place" onClick={place} disabled={busy || !cart.length} title="Make the bill (F9)">
          {busy ? "Making bill…" : <><i className="fa-solid fa-receipt" /> Make bill · {formatINR(totals.total)}</>}
        </button>
      </div>
    </>
  );

  return (
    <div className="ct">
      <div className="ac-page-head">
        <div>
          <h1>Counter billing</h1>
          <p>Tap items, take payment, and send the bill to the customer's phone. Every bill is a proper GST invoice.</p>
        </div>
        <div className="ct-head-tools">
          {companyList.length > 1 && (
            <select className="ac-select ct-company" value={company?._id || ""} onChange={(e) => setCompanyId(e.target.value)} aria-label="Billing as">
              {companyList.map((c) => <option key={c._id} value={c._id}>{c.compnayName}</option>)}
            </select>
          )}
          <button type="button" className="ac-btn ac-btn-ghost" onClick={() => setPosOpen(true)} title="Printer, barcode scanner and card machine">
            <i className="fa-solid fa-print" /> POS devices <span className={`ct-dot ${pos.printer.mode === "direct" && printer.connected ? "on" : ""}`} aria-hidden="true" />
          </button>
          <button type="button" className="ac-btn ac-btn-ghost" onClick={() => setReportOpen(true)}><i className="fa-solid fa-chart-column" /> Day report</button>
        </div>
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
              <input ref={searchRef} className="ac-input" placeholder="Search items (Enter adds the first match)" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={searchEnter} aria-keyshortcuts="F2" />
            </div>
            <button type="button" className="ac-btn ac-btn-ghost" onClick={() => setCustomOpen(true)}><i className="fa-solid fa-plus" /> Custom item</button>
          </div>
          <p className="ct-keys" aria-hidden="true"><kbd>F2</kbd> search <kbd>F4</kbd> hold <kbd>F9</kbd> make bill</p>

          {(cats.length > 0 || popularItems.length > 0) && (
            <div className="ct-cats" role="tablist">
              {["all", ...(popularItems.length ? [POPULAR] : []), ...cats].map((c) => (
                <button key={c} type="button" role="tab" aria-selected={cat === c} className={cat === c ? "on" : ""} onClick={() => setCat(c)}>
                  {c === "all" ? "All" : c === POPULAR ? <><i className="fa-solid fa-fire" /> Popular</> : c}
                </button>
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
                const r = rank.get(String(it.name).toLowerCase());
                return (
                  <button key={it._id} type="button" className={`ct-tile ${q ? "has" : ""}`} onClick={() => add(it)}>
                    <b>{it.name}</b>
                    <span>{formatINR(it.price)}</span>
                    {r !== undefined && r < 3 && <small className="ct-hot" title="One of your best sellers"><i className="fa-solid fa-fire" /></small>}
                    {q > 0 && <em>{q}</em>}
                  </button>
                );
              })}
              {shown.length === 0 && <p className="ct-none">{cat === POPULAR ? "Sell something at the counter and your best sellers appear here." : `No item matches “${search}”.`}</p>}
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
      {(cart.length > 0 || held.length > 0) && (
        <button type="button" className="ct-bar" onClick={() => setSheet(true)}>
          <span><i className="fa-solid fa-basket-shopping" /> {totals.count} item{totals.count === 1 ? "" : "s"}{held.length > 0 && <em className="ct-bar-held">{held.length} on hold</em>}</span>
          <b>{cart.length ? `View bill · ${formatINR(totals.total)}` : "Held bills"}</b>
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
            <div className="ac-field"><label htmlFor="cu-p">Price (₹)</label><input id="cu-p" className="ac-input" inputMode="decimal" value={custom.price} onChange={(e) => setCustom({ ...custom, price: digits(e.target.value) })} placeholder="0" /></div>
            <div className="ac-field"><label htmlFor="cu-g">GST %</label>
              <select id="cu-g" className="ac-select" value={custom.gstRate} onChange={(e) => setCustom({ ...custom, gstRate: e.target.value })}>
                {[0, 5, 12, 18, 28].map((g) => <option key={g} value={g}>{g}%</option>)}
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <CounterReport open={reportOpen} onClose={() => setReportOpen(false)} company={company?.compnayName} />
      <PosSettings open={posOpen} onClose={() => setPosOpen(false)} />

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

/** After "Make bill": collect the UPI payment, then hand the bill to the customer's phone (or print it). */
const BillDone = ({ bill, token, company, phone, setPhone, busy, onReceived, onView, onClose }) => {
  const { API_URL } = useContext(Context);
  const [paper, setPaperState] = useState(getPaper());
  const owed = bill ? round2(num(bill.totalAmount) - num(bill.paidAmount)) : 0;
  const upiId = UPI_RE.test(company?.upiId || "") ? company.upiId : "";
  const payQr = useQr(bill && owed > 0 && upiId ? upiLink({ upiId, name: company.bankAccountName || company.compnayName, amount: owed, note: bill.invoiceNumber }) : "", 280);
  const link = token ? `${window.location.origin}/d/${token}` : "";
  const linkQr = useQr(link, 220);

  if (!bill) return null;
  const to = waNumber(phone || bill.customer?.phone);
  const msg = `Thank you for visiting ${bill.company?.name || ""}!\nYour bill ${bill.invoiceNumber} for ${formatINR(bill.totalAmount)}${link ? `:\n${link}` : ""}`;
  const paid = owed <= 0;
  const parts = (bill.payments || []).filter((p) => num(p.amount) > 0);

  const copy = async () => { try { await navigator.clipboard.writeText(link); toast.success("Link copied"); } catch { toast.error("Copy failed"); } };
  const share = async () => { try { await navigator.share({ title: `Bill ${bill.invoiceNumber}`, text: msg, url: link }); } catch { /* cancelled */ } };
  const printIt = () => printNow(bill);

  return (
    <Modal open onClose={onClose} title={`Bill ${bill.invoiceNumber}`} width={480}
      footer={<><button className="ac-btn ac-btn-ghost" onClick={onView}><i className="fa-solid fa-file-invoice" /> View invoice</button><button className="ac-btn ac-btn-primary" onClick={onClose}><i className="fa-solid fa-plus" /> New bill</button></>}>
      <div className="ct-done">
        <div className={`ct-total ${paid ? "paid" : "due"}`}>
          <span>{paid ? <><i className="fa-solid fa-circle-check" /> Paid</> : "To collect"}</span>
          <b>{formatINR(paid ? bill.totalAmount : owed)}</b>
        </div>

        {parts.length > 0 && (
          <ul className="ct-parts" aria-label="Payments received">
            {parts.map((p, i) => <li key={p._id || i}><span><i className={`fa-solid ${p.method === "UPI" ? "fa-qrcode" : p.method === "Card" ? "fa-credit-card" : "fa-money-bill-wave"}`} /> {p.method}</span><b>{formatINR(p.amount)}</b></li>)}
            {!paid && <li className="due"><span><i className="fa-solid fa-hourglass-half" /> Still to collect</span><b>{formatINR(owed)}</b></li>}
          </ul>
        )}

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

        <div className="ct-print">
          <button type="button" className="ac-btn ac-btn-ghost" onClick={printIt}><i className="fa-solid fa-print" /> Print receipt</button>
          <select className="ac-select" value={paper} onChange={(e) => { setPaper(e.target.value); setPaperState(e.target.value); }} aria-label="Receipt paper size">
            <option value="80mm">80 mm paper</option><option value="58mm">58 mm paper</option>
          </select>
        </div>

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

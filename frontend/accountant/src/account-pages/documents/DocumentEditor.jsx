import React, { useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./documents.css";
import { Context } from "../../context/Context";
import Modal from "../components/Modal";
import ShareModal from "./ShareModal";
import SmartFillModal from "./SmartFillModal";
import { SmartChecks, RiskBanner } from "./SmartChecks";
import { DOCS, GST_SLABS, PAY_METHODS } from "./docConfig";
import { INDIAN_STATES, isInterState } from "../../utils/states";
import { addDaysISO, apiError, authHeaders, formatINR, todayISO } from "../../utils/format";
import { isPlanError } from "../../utils/planBus";
import ItemNameInput from "./ItemNameInput";

const blankLine = () => ({ key: Math.random().toString(36).slice(2), name: "", hsnCode: "", unit: "", quantity: "1", price: "", discount: "", gstRate: "18" });
const num = (v) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : 0);
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * One editor for invoices, quotations, proforma invoices, delivery challans,
 * credit notes and sales returns. `type` picks the labels and the API.
 */
const DocumentEditor = ({ type }) => {
  const cfg = DOCS[type];
  const isInvoice = type === "invoice";
  const isCredit = type === "creditnote" || type === "salesreturn";
  const { id } = useParams();                 // present when editing
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();

  const { API_URL, UserCustomerData, items: catalogue, companyList, GetSignature, invoices, loadAllData, planInfo, openUpgrade } = useContext(Context);

  const [number, setNumber] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [signatureId, setSignatureId] = useState("");
  const [date, setDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState(isInvoice ? addDaysISO(15) : cfg.validityDays ? addDaysISO(cfg.validityDays) : "");
  const [placeOfSupply, setPlaceOfSupply] = useState("");
  const [lines, setLines] = useState([blankLine()]);
  const [additional, setAdditional] = useState("");
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState(cfg.defaultTerms || "");
  const [reason, setReason] = useState("");
  const [vehicleNo, setVehicleNo] = useState("");
  const [transporter, setTransporter] = useState("");
  const [refInvoiceId, setRefInvoiceId] = useState("");
  const [adjust, setAdjust] = useState(!!cfg.adjustsByDefault);
  const [received, setReceived] = useState("");
  const [method, setMethod] = useState("Cash");
  const [repeat, setRepeat] = useState(false);
  const [freq, setFreq] = useState("monthly");
  const [repeatEnd, setRepeatEnd] = useState("");
  const [repeatEmail, setRepeatEmail] = useState(false);
  const [showMore, setShowMore] = useState(false);

  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [sharing, setSharing] = useState(null);
  const [quickCustomer, setQuickCustomer] = useState(null);
  const [smartOpen, setSmartOpen] = useState(false);
  const [issues, setIssues] = useState([]);
  const [risk, setRisk] = useState(null);

  const company = companyList.find((c) => c._id === companyId);
  const customer = UserCustomerData.find((c) => c._id === customerId);
  const signature = GetSignature.find((s) => s._id === signatureId);

  // at the plan limit: say so right away instead of after the form is filled in
  const atLimit = isInvoice && !id && !!planInfo?.invoices?.blocked;
  useEffect(() => {
    if (!atLimit) return;
    const i = planInfo.invoices;
    openUpgrade({
      code: "PLAN_LIMIT", plan: planInfo.plan, used: i.used, limit: i.limit, resetsOn: i.resetsOn, upgradeTo: planInfo.suggested,
      message: `You have used all ${i.limit} invoices on the ${planInfo.planName} plan${i.period === "month" ? " this month" : ""}. Upgrade to keep creating invoices.`,
    });
  }, [atLimit]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- defaults ----------
  useEffect(() => {
    if (!companyId && companyList.length) setCompanyId(companyList[0]._id);
  }, [companyList, companyId]);
  useEffect(() => {
    if (!signatureId && GetSignature.length) setSignatureId(GetSignature[0]._id);
  }, [GetSignature, signatureId]);

  // place of supply defaults to the state in the company's GSTIN
  useEffect(() => {
    if (placeOfSupply || !company) return;
    const code = String(company.companyGST || "").slice(0, 2);
    setPlaceOfSupply(INDIAN_STATES.find((s) => s.startsWith(code)) || "");
  }, [company, placeOfSupply]);

  // next number preview
  useEffect(() => {
    if (id) return;
    const url = isInvoice ? `${API_URL}/invoice/get` : `${API_URL}/documents/number?type=${type}`;
    axios.get(url, authHeaders())
      .then((r) => setNumber(r.data.invoiceNumber || r.data.docNumber || ""))
      .catch(() => setNumber(""));
  }, [API_URL, type, isInvoice, id]);

  // ---------- load existing document for editing ----------
  useEffect(() => {
    if (!id || isInvoice) return;
    axios.get(`${API_URL}/documents/get/${id}`, authHeaders())
      .then(({ data }) => {
        const d = data.document;
        setNumber(d.docNumber);
        setCustomerId(String(d.customer?.customerId || ""));
        setCompanyId(String(d.company?.companyId || ""));
        setSignatureId(String(d.signature?.signatureId || ""));
        setDate((d.date || "").slice(0, 10) || todayISO());
        setDueDate((d.validUntil || "").slice(0, 10));
        setPlaceOfSupply(d.placeOfSupply || "");
        setLines((d.items || []).map((i) => ({
          key: i._id, name: i.name, hsnCode: i.hsnCode || "", unit: i.unit || "", quantity: String(i.quantity),
          price: String(i.price), discount: i.discount ? String(i.discount) : "", gstRate: String(i.gstRate ?? 0),
        })));
        setAdditional(d.additionalCharges ? String(d.additionalCharges) : "");
        setNotes(d.notes || ""); setTerms(d.terms || cfg.defaultTerms || ""); setReason(d.reason || "");
        setVehicleNo(d.vehicleNo || ""); setTransporter(d.transporter || "");
        setRefInvoiceId(String(d.refInvoice?.invoiceId || ""));
      })
      .catch((err) => { toast.error(apiError(err, "Could not load this document")); navigate(cfg.listPath); })
      .finally(() => setLoading(false));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- money ----------
  const noGst = company?.gstEnabled === false;   // this business does not charge GST: every line is 0%
  const calc = useMemo(() => {
    const rows = lines.map((l) => {
      const taxable = Math.max(0, num(l.quantity) * num(l.price) - num(l.discount));
      const tax = noGst ? 0 : (taxable * num(l.gstRate)) / 100;
      return { taxable: r2(taxable), tax: r2(tax), total: r2(taxable + tax) };
    });
    const subTotal = r2(rows.reduce((s, r) => s + r.taxable, 0));
    const tax = r2(rows.reduce((s, r) => s + r.tax, 0));
    const extra = Math.max(0, num(additional));
    const inter = isInterState(company?.companyGST, placeOfSupply);
    return { rows, subTotal, tax, extra, inter, total: r2(subTotal + tax + extra) };
  }, [lines, additional, company, placeOfSupply, noGst]);

  // ---------- lines ----------
  const setLine = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const removeLine = (key) => setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.key !== key) : [blankLine()]));

  const addFromCatalogue = (e) => {
    const item = catalogue.find((i) => i._id === e.target.value);
    e.target.value = "";
    if (!item) return;
    const line = {
      key: Math.random().toString(36).slice(2), name: item.name, hsnCode: item.hsnCode || "", unit: item.unit || "",
      quantity: "1", price: String(item.price ?? ""), discount: item.discount ? String(item.discount) : "",
      gstRate: String(item.gstRate ?? 18),
    };
    // reuse an empty first row instead of leaving a blank line behind
    setLines((ls) => (ls.length === 1 && !ls[0].name && !ls[0].price ? [line] : [...ls, line]));
  };

  // picking a saved item from the name box of a line fills that whole line
  const pickForLine = (key, item) => setLine(key, {
    name: item.name, hsnCode: item.hsnCode || "", unit: item.unit || "",
    price: String(item.price ?? ""), discount: item.discount ? String(item.discount) : "",
    gstRate: String(item.gstRate ?? 18),
  });

  // credit notes / returns: pick the invoice they refer to and start from its lines
  const pickInvoice = (invId) => {
    setRefInvoiceId(invId);
    const inv = invoices.find((i) => i._id === invId);
    if (!inv) return;
    if (inv.customer?.customerId) setCustomerId(String(inv.customer.customerId));
    if (inv.placeOfSupply) setPlaceOfSupply(inv.placeOfSupply);
    setLines((inv.items || []).map((i) => ({
      key: Math.random().toString(36).slice(2), name: i.name, hsnCode: i.hsnCode || "", unit: i.unit || "",
      quantity: String(i.quantity), price: String(i.price), discount: i.discount ? String(i.discount) : "", gstRate: String(i.gstRate ?? 0),
    })));
  };

  const refChoices = useMemo(
    () => invoices.filter((i) => i.displayStatus !== "cancelled" && (!customerId || String(i.customer?.customerId) === String(customerId))),
    [invoices, customerId]
  );

  // ---------- repeat a previous invoice (so regular customers take two taps) ----------
  const lineBlank = lines.length === 1 && !lines[0].name.trim() && !lines[0].price;
  const lastInvoice = useMemo(() => {
    if (!isInvoice || id || !customerId) return null;
    const mine = invoices.filter((i) => i.displayStatus !== "cancelled" && String(i.customer?.customerId) === String(customerId));
    return mine.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))[0] || null;
  }, [invoices, customerId, isInvoice, id]);

  const copyFrom = (inv) => {
    if (inv.customer?.customerId) setCustomerId(String(inv.customer.customerId));
    if (inv.company?.companyId) setCompanyId(String(inv.company.companyId));
    if (inv.placeOfSupply) setPlaceOfSupply(inv.placeOfSupply);
    if (inv.signature?.signatureId) setSignatureId(String(inv.signature.signatureId));
    if (inv.Remark) setNotes(inv.Remark);
    if (inv.terms) setTerms(inv.terms);
    if (inv.additionalCharges) setAdditional(String(inv.additionalCharges));
    // keep the same payment terms (days between the invoice date and the due date)
    if (inv.dueDate && inv.date) {
      const days = Math.round((new Date(inv.dueDate) - new Date(inv.date)) / 86400000);
      if (days >= 0 && days <= 365) setDueDate(addDaysISO(days));
    }
    setLines((inv.items || []).map((i) => ({
      key: Math.random().toString(36).slice(2), name: i.name, hsnCode: i.hsnCode || "", unit: i.unit || "",
      quantity: String(i.quantity), price: String(i.price), discount: i.discount ? String(i.discount) : "", gstRate: String(i.gstRate ?? 18),
    })));
  };

  // "Duplicate" on the invoice list opens this page with ?from=<invoice id>
  const fromId = search.get("from");
  useEffect(() => {
    if (!fromId || !isInvoice || id) return;
    const inv = invoices.find((i) => i._id === fromId);
    if (!inv) return;
    copyFrom(inv);
    toast.info(`Copied from invoice ${inv.invoiceNumber}. Check the amounts and save.`);
    setSearch({}, { replace: true });
  }, [fromId, invoices]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- smart fill: load what was read from a message / photo ----------
  const applyDraft = (draft, meta = {}) => {
    const c = draft.customer || {};
    if (c.matchedId && UserCustomerData.some((x) => x._id === c.matchedId)) setCustomerId(c.matchedId);
    else if (c.name) setQuickCustomer({ name: c.name, phone: c.phone || "", email: c.email || "", gstNumber: c.gstin || "" });

    const fresh = (draft.items || []).map((i) => ({
      key: Math.random().toString(36).slice(2), name: i.name, hsnCode: i.hsn || "", unit: i.unit || "",
      quantity: String(i.quantity ?? 1), price: i.price == null ? "" : String(i.price), discount: i.discount ? String(i.discount) : "",
      gstRate: String(GST_SLABS.includes(Number(i.gstRate)) ? i.gstRate : 18),
    }));
    if (fresh.length) setLines(fresh);
    if (draft.dueInDays != null && cfg.dueLabel) setDueDate(addDaysISO(draft.dueInDays));
    if (draft.invoiceDate) setDate(draft.invoiceDate);
    if (draft.placeOfSupplyCode) setPlaceOfSupply(INDIAN_STATES.find((s) => s.startsWith(draft.placeOfSupplyCode)) || "");
    if (draft.notes) setNotes((n) => n || draft.notes);

    setSmartOpen(false);
    toast.success("Filled in from your message — please check every line before saving.", { autoClose: 7000 });
    if (meta.note) toast.info(meta.note, { autoClose: 9000 });
    if (c.gstinNote) toast.warn(`The GSTIN “${c.gstinNote}” looks invalid, so it was not used.`, { autoClose: 9000 });
    const unpriced = fresh.filter((l) => !l.price).length;
    if (unpriced) toast.warn(`${unpriced} item${unpriced === 1 ? " has" : "s have"} no price yet — fill ${unpriced === 1 ? "it" : "them"} in.`, { autoClose: 9000 });
  };

  // ---------- live checks (duplicates, GSTIN, tax split…) — advisory only ----------
  const checkPayload = useMemo(() => JSON.stringify({
    type, editingId: id, number: isInvoice ? number : "", date, dueDate, placeOfSupply, additionalCharges: calc.extra, customerId, companyId,
    items: lines.filter((l) => l.name.trim()).map((l) => ({ name: l.name, hsnCode: l.hsnCode, quantity: num(l.quantity), price: num(l.price), discount: num(l.discount), gstRate: noGst ? 0 : num(l.gstRate) })),
  }), [noGst, type, id, isInvoice, number, date, dueDate, placeOfSupply, calc.extra, customerId, companyId, lines]);
  useEffect(() => {
    if (loading || !(customerId || lines.some((l) => l.name.trim()))) { setIssues([]); return undefined; }
    const timer = setTimeout(() => {
      axios.post(`${API_URL}/smart/check`, JSON.parse(checkPayload), authHeaders())
        .then((r) => setIssues(r.data.issues || []))
        .catch(() => setIssues([]));                       // older server / offline: no warnings, nothing breaks
    }, 900);
    return () => clearTimeout(timer);
  }, [checkPayload, loading, customerId, API_URL]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- warn before extending credit to a late payer ----------
  useEffect(() => {
    setRisk(null);
    if (!customerId || isCredit) return;
    let live = true;
    axios.get(`${API_URL}/smart/risk`, { ...authHeaders(), params: { customerId } })
      .then((r) => { if (live) setRisk(r.data); })
      .catch(() => {});
    return () => { live = false; };
  }, [customerId, isCredit, API_URL]);

  // ---------- validation + save ----------
  const validate = () => {
    const e = {};
    if (!customer) e.customer = "Choose a customer";
    if (!company) e.company = companyList.length ? "Choose your company" : "Add your company first";
    const filled = lines.filter((l) => l.name.trim());
    if (!filled.length) e.lines = "Add at least one item";
    else if (filled.some((l) => num(l.quantity) <= 0)) e.lines = "Every item needs a quantity above zero";
    else if (filled.some((l) => num(l.price) < 0)) e.lines = "Prices cannot be negative";
    if (isInvoice && num(received) > calc.total + 0.001) e.received = "Cannot be more than the total";
    if (isCredit && refInvoiceId) {
      const inv = invoices.find((i) => i._id === refInvoiceId);
      if (inv && calc.total > inv.totalAmount + 0.01) e.lines = `Cannot exceed the invoice total of ${formatINR(inv.totalAmount)}`;
    }
    setErrors(e);
    if (Object.keys(e).length) toast.error(Object.values(e)[0]);
    return Object.keys(e).length === 0;
  };

  const save = async (thenShare = false) => {
    if (!validate()) return;
    setSaving(true);

    const items = lines.filter((l) => l.name.trim()).map((l) => ({
      name: l.name.trim(), hsnCode: l.hsnCode, unit: l.unit, quantity: num(l.quantity), price: num(l.price),
      discount: num(l.discount), gstRate: noGst ? 0 : num(l.gstRate),
    }));
    const common = {
      customer: {
        _id: customer._id, name: customer.name, phone: customer.phone, gstNumber: customer.gstNumber,
        email: customer.email, address: customer.address || {},
      },
      company: {
        _id: company._id, compnayName: company.compnayName, companyGST: company.companyGST, companyAddress: company.companyAddress,
        companyCity: company.companyCity, companyMobileNo: company.companyMobileNo, companyEmail: company.companyEmail,
        companyProfile: company.companyProfile,
      },
      signature: signature || undefined,
      items,
      additionalCharges: calc.extra,
      placeOfSupply,
      date,
    };

    try {
      let record;
      if (isInvoice) {
        const { data } = await axios.post(`${API_URL}/invoice/create`, {
          ...common, dueDate: dueDate || undefined, Remark: notes, terms, Receipt: method, amountReceived: num(received),
          recurring: repeat ? { frequency: freq, endDate: repeatEnd || undefined, emailCustomer: repeatEmail } : undefined,
        }, authHeaders());
        record = data.invoice;
        toast.success(`Invoice ${record.invoiceNumber} created`);
        (data.stockWarnings || []).forEach((w) => toast.warn(w));
        if (data.recurring) toast.info(`Next invoice is scheduled for ${new Date(data.recurring.nextRunDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`);
      } else {
        const body = {
          ...common, type, validUntil: dueDate || undefined, notes, terms, reason, vehicleNo, transporter,
          refInvoiceId: refInvoiceId || undefined, adjustInvoice: adjust,
        };
        const { data } = id
          ? await axios.put(`${API_URL}/documents/update/${id}`, body, authHeaders())
          : await axios.post(`${API_URL}/documents/create`, body, authHeaders());
        record = data.document;
        toast.success(`${cfg.label} ${record.docNumber} ${id ? "updated" : "created"}`);
        if (data.adjusted > 0) toast.info(`${formatINR(data.adjusted)} adjusted against the invoice`);
        (data.stockWarnings || []).forEach((w) => toast.warn(w));
      }
      await loadAllData();
      if (thenShare) setSharing(record);
      else navigate(cfg.listPath);
    } catch (err) {
      if (!isPlanError(err)) toast.error(apiError(err, `Could not save the ${cfg.label.toLowerCase()}`));   // plan limits open the upgrade popup instead
    } finally {
      setSaving(false);
    }
  };

  // ---------- quick add customer ----------
  const saveQuickCustomer = async () => {
    if (!quickCustomer.name.trim()) return toast.error("Enter the customer's name");
    try {
      const { data } = await axios.post(`${API_URL}/customer/create`, quickCustomer, authHeaders());
      await loadAllData();
      setCustomerId(data.customer._id);
      setQuickCustomer(null);
      toast.success("Customer added");
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  if (loading) return <div className="de"><div className="ac-skel" style={{ height: 420 }} /></div>;

  const err = (k) => errors[k] && <small className="ac-error">{errors[k]}</small>;

  return (
    <div className="de">
      <div className="ac-page-head">
        <div>
          <h1>{id ? `Edit ${cfg.label}` : `New ${cfg.label}`}</h1>
          <p>{number ? `${cfg.label} no. ${number}` : cfg.blurb}</p>
        </div>
        <div className="ac-actions">
          {!id && (
            <button type="button" className="ac-btn ac-btn-ghost de-smart" onClick={() => setSmartOpen(true)} title="Fill this in from a pasted message or a photo of a bill">
              <i className="fa-solid fa-wand-magic-sparkles" /> Smart fill
              {planInfo?.enforced && planInfo?.features && planInfo.features.ai === false && <em>Standard</em>}
            </button>
          )}
          <Link to={cfg.listPath} className="ac-btn ac-btn-ghost">Cancel</Link>
        </div>
      </div>

      {isInvoice && !id && planInfo?.invoices?.limit != null && (planInfo.invoices.blocked || planInfo.invoices.nearLimit) && (
        <div className={`de-plan ${planInfo.invoices.blocked ? "blocked" : ""}`}>
          <span>
            <i className={`fa-solid ${planInfo.invoices.blocked ? "fa-circle-exclamation" : "fa-gauge-high"}`} />{" "}
            {planInfo.invoices.blocked
              ? `You've used all ${planInfo.invoices.limit} invoices on the ${planInfo.planName} plan.`
              : `${planInfo.invoices.remaining} invoice${planInfo.invoices.remaining === 1 ? "" : "s"} left on the ${planInfo.planName} plan (${planInfo.invoices.used} of ${planInfo.invoices.limit} used).`}
          </span>
          {planInfo.suggested && planInfo.canPay !== false && (
            <button onClick={() => openUpgrade({ message: "Choose a plan to keep working without limits.", upgradeTo: planInfo.suggested })}>Upgrade</button>
          )}
        </div>
      )}

      <SmartChecks issues={issues} />

      <div className="de-layout">
        <div className="de-main">
          {/* ---------- party ---------- */}
          <section className="ac-card">
            <div className="ac-card-head"><h2>Parties</h2></div>
            <div className="ac-form-grid">
              <div className="ac-field">
                <label htmlFor="de-customer">Customer *</label>
                <div className="de-inline">
                  <select id="de-customer" className="ac-select" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                    <option value="">Select customer</option>
                    {UserCustomerData.map((c) => <option key={c._id} value={c._id}>{c.name}{c.gstNumber ? ` · ${c.gstNumber}` : ""}</option>)}
                  </select>
                  <button type="button" className="ac-btn ac-btn-ghost" onClick={() => setQuickCustomer({ name: "", phone: "", email: "", gstNumber: "" })} title="Add customer">
                    <i className="fa-solid fa-plus" />
                  </button>
                </div>
                {err("customer")}
              </div>
              <div className="ac-field">
                <label htmlFor="de-company">Your company *</label>
                <select id="de-company" className="ac-select" value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                  <option value="">Select company</option>
                  {companyList.map((c) => <option key={c._id} value={c._id}>{c.compnayName}</option>)}
                </select>
                {err("company")}
                {!companyList.length && <small className="ac-error"><Link to="/503/company">Set up your company →</Link></small>}
              </div>
              {lastInvoice && lineBlank && (
                <div className="de-repeat span-2">
                  <span><i className="fa-solid fa-rotate-right" /> Last invoice for {customer?.name || "this customer"}: <b>{lastInvoice.invoiceNumber}</b> · {(lastInvoice.items || []).length} item{(lastInvoice.items || []).length === 1 ? "" : "s"} · {formatINR(lastInvoice.totalAmount)}</span>
                  <button type="button" className="ac-btn ac-btn-primary ac-btn-sm" onClick={() => { copyFrom(lastInvoice); toast.success("Items copied. Change the quantity or rate if needed."); }}>Repeat it</button>
                </div>
              )}
              {risk?.message && <div className="span-2"><RiskBanner risk={risk.risk} message={risk.message} customerId={customerId} /></div>}
              {customer && (
                <div className="de-party span-2">
                  <b>{customer.name}</b>
                  <span>{[customer.address?.line1, customer.address?.city, customer.address?.state].filter(Boolean).join(", ") || "No address saved"}</span>
                  <span>{customer.gstNumber ? `GSTIN ${customer.gstNumber}` : "Unregistered customer"}{customer.phone ? ` · ${customer.phone}` : ""}</span>
                </div>
              )}
            </div>
          </section>

          {/* ---------- details ---------- */}
          <section className="ac-card">
            <div className="ac-card-head"><h2>{cfg.label} details</h2></div>
            <div className="ac-form-grid">
              <div className="ac-field">
                <label htmlFor="de-date">{cfg.dateLabel}</label>
                <input id="de-date" type="date" className="ac-input" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              {cfg.dueLabel && (
                <div className="ac-field">
                  <label htmlFor="de-due">{cfg.dueLabel}</label>
                  <input id="de-due" type="date" className="ac-input" value={dueDate} min={date} onChange={(e) => setDueDate(e.target.value)} />
                </div>
              )}
              <div className="ac-field span-2">
                <label htmlFor="de-pos">Place of supply</label>
                <select id="de-pos" className="ac-select" value={placeOfSupply} onChange={(e) => setPlaceOfSupply(e.target.value)}>
                  <option value="">Select state</option>
                  {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
                <small className="de-hint">{noGst ? "This company does not charge GST." : calc.inter ? "Different state → IGST applies." : "Same state → CGST + SGST apply."}</small>
              </div>

              {isCredit && (
                <>
                  <div className="ac-field span-2">
                    <label htmlFor="de-ref">Against invoice</label>
                    <select id="de-ref" className="ac-select" value={refInvoiceId} onChange={(e) => pickInvoice(e.target.value)}>
                      <option value="">— none —</option>
                      {refChoices.map((i) => <option key={i._id} value={i._id}>{i.invoiceNumber} · {i.customer?.name} · {formatINR(i.totalAmount)}</option>)}
                    </select>
                    <small className="de-hint">Choosing an invoice fills in its items — change the quantities to match what is being credited or returned.</small>
                  </div>
                  <div className="ac-field span-2">
                    <label htmlFor="de-reason">Reason</label>
                    <input id="de-reason" className="ac-input" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={type === "creditnote" ? "e.g. Price correction, goods returned" : "e.g. Damaged on arrival"} />
                  </div>
                  {refInvoiceId && (
                    <label className="de-check span-2">
                      <input type="checkbox" checked={adjust} onChange={(e) => setAdjust(e.target.checked)} />
                      Reduce the outstanding balance of that invoice by this amount
                    </label>
                  )}
                </>
              )}

              {type === "challan" && (
                <>
                  <div className="ac-field"><label htmlFor="de-veh">Vehicle number</label><input id="de-veh" className="ac-input" value={vehicleNo} maxLength={30} onChange={(e) => setVehicleNo(e.target.value.toUpperCase())} placeholder="GJ01AB1234" /></div>
                  <div className="ac-field"><label htmlFor="de-trn">Transporter</label><input id="de-trn" className="ac-input" value={transporter} maxLength={80} onChange={(e) => setTransporter(e.target.value)} /></div>
                </>
              )}
            </div>
          </section>

          {/* ---------- items ---------- */}
          <section className="ac-card">
            <div className="ac-card-head">
              <h2>Items</h2>
              <select className="ac-select de-pick" onChange={addFromCatalogue} defaultValue="" aria-label="Add from your items">
                <option value="">+ Add from my items</option>
                {catalogue.map((i) => <option key={i._id} value={i._id}>{i.name} · {formatINR(i.price)}{i.quantity !== undefined && i.quantity !== null ? ` · ${i.quantity} in stock` : ""}</option>)}
              </select>
            </div>

            <div className="de-lines">
              <div className="de-line de-line-head" aria-hidden="true">
                <span>Item</span><span>HSN/SAC</span><span>Qty</span><span>Price (₹)</span><span>Disc. (₹)</span><span>GST</span><span className="r">Amount</span><span />
              </div>
              {lines.map((l, idx) => (
                <div className="de-line" key={l.key}>
                  <div className="de-cell de-name" data-label="Item">
                    <ItemNameInput placeholder={`Item ${idx + 1} name`} value={l.name} catalogue={catalogue} onChange={(name) => setLine(l.key, { name })} onPick={(item) => pickForLine(l.key, item)} />
                  </div>
                  <div className="de-cell" data-label="HSN/SAC"><input className="ac-input" value={l.hsnCode} inputMode="numeric" onChange={(e) => setLine(l.key, { hsnCode: e.target.value })} /></div>
                  <div className="de-cell" data-label="Qty"><input className="ac-input" type="number" min="0" step="any" value={l.quantity} onChange={(e) => setLine(l.key, { quantity: e.target.value })} /></div>
                  <div className="de-cell" data-label="Price (₹)"><input className="ac-input" type="number" min="0" step="0.01" value={l.price} onChange={(e) => setLine(l.key, { price: e.target.value })} /></div>
                  <div className="de-cell" data-label="Discount (₹)"><input className="ac-input" type="number" min="0" step="0.01" value={l.discount} onChange={(e) => setLine(l.key, { discount: e.target.value })} /></div>
                  <div className="de-cell" data-label="GST">
                    {noGst
                      ? <select className="ac-select" value="0" disabled aria-label="No GST"><option value="0">No GST</option></select>
                      : <select className="ac-select" value={l.gstRate} onChange={(e) => setLine(l.key, { gstRate: e.target.value })}>
                        {GST_SLABS.map((r) => <option key={r} value={r}>{r}%</option>)}
                      </select>}
                  </div>
                  <div className="de-cell de-amt" data-label="Amount">{formatINR(calc.rows[idx]?.total)}</div>
                  <div className="de-cell de-x">
                    <button type="button" className="ac-icon-btn danger" onClick={() => removeLine(l.key)} aria-label="Remove item"><i className="fa-solid fa-trash" /></button>
                  </div>
                </div>
              ))}
            </div>
            {err("lines")}

            <button type="button" className="ac-btn ac-btn-ghost ac-btn-sm de-add" onClick={() => setLines((ls) => [...ls, blankLine()])}>
              <i className="fa-solid fa-plus" /> Add another line
            </button>
          </section>

          {/* ---------- notes ---------- */}
          <section className="ac-card">
            <div className="ac-card-head">
              <h2>Notes &amp; terms</h2>
              <button type="button" className="ac-link de-toggle" onClick={() => setShowMore(!showMore)}>{showMore ? "Hide" : "Edit terms"}</button>
            </div>
            <div className="ac-field">
              <label htmlFor="de-notes">Note to customer</label>
              <textarea id="de-notes" className="ac-textarea" rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Thank you for your business!" />
            </div>
            {showMore && (
              <div className="ac-field" style={{ marginTop: 14 }}>
                <label htmlFor="de-terms">Terms &amp; conditions</label>
                <textarea id="de-terms" className="ac-textarea" rows={4} maxLength={2000} value={terms} onChange={(e) => setTerms(e.target.value)} />
              </div>
            )}
          </section>
        </div>

        {/* ---------- summary ---------- */}
        <aside className="de-side">
          <div className="ac-card de-summary">
            <div className="ac-card-head"><h2>Summary</h2></div>
            <dl>
              <div><dt>Taxable value</dt><dd>{formatINR(calc.subTotal)}</dd></div>
              {noGst ? null : calc.inter
                ? <div><dt>IGST</dt><dd>{formatINR(calc.tax)}</dd></div>
                : <><div><dt>CGST</dt><dd>{formatINR(calc.tax / 2)}</dd></div><div><dt>SGST</dt><dd>{formatINR(calc.tax / 2)}</dd></div></>}
              <div className="de-extra">
                <dt>Additional charges</dt>
                <dd><input className="ac-input" type="number" min="0" step="0.01" placeholder="0.00" value={additional} onChange={(e) => setAdditional(e.target.value)} aria-label="Additional charges" /></dd>
              </div>
              <div className="de-total"><dt>Total</dt><dd>{formatINR(calc.total)}</dd></div>
            </dl>

            {isInvoice && (
              <div className="de-pay">
                <div className="ac-field">
                  <label htmlFor="de-recv">Amount received now (₹)</label>
                  <input id="de-recv" className="ac-input" type="number" min="0" step="0.01" placeholder="0.00" value={received} onChange={(e) => setReceived(e.target.value)} />
                  {err("received")}
                </div>
                <div className="ac-field">
                  <label htmlFor="de-method">Received via</label>
                  <select id="de-method" className="ac-select" value={method} onChange={(e) => setMethod(e.target.value)}>
                    {PAY_METHODS.map((m) => <option key={m}>{m}</option>)}
                  </select>
                </div>
                {num(received) > 0 && <p className="de-balance">Balance due: <b>{formatINR(Math.max(0, calc.total - num(received)))}</b></p>}

                <label className="de-check">
                  <input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} />
                  Repeat this invoice automatically
                </label>
                {repeat && (
                  <div className="de-repeat">
                    <div className="ac-field">
                      <label htmlFor="de-freq">How often</label>
                      <select id="de-freq" className="ac-select" value={freq} onChange={(e) => setFreq(e.target.value)}>
                        <option value="weekly">Every week</option><option value="monthly">Every month</option>
                        <option value="quarterly">Every 3 months</option><option value="yearly">Every year</option>
                      </select>
                    </div>
                    <div className="ac-field">
                      <label htmlFor="de-rend">Stop after (optional)</label>
                      <input id="de-rend" type="date" className="ac-input" value={repeatEnd} min={date} onChange={(e) => setRepeatEnd(e.target.value)} />
                    </div>
                    <label className="de-check">
                      <input type="checkbox" checked={repeatEmail} onChange={(e) => setRepeatEmail(e.target.checked)} />
                      Email each one to the customer
                    </label>
                  </div>
                )}
              </div>
            )}

            <div className="ac-field" style={{ marginTop: 14 }}>
              <label htmlFor="de-sign">Signature</label>
              <select id="de-sign" className="ac-select" value={signatureId} onChange={(e) => setSignatureId(e.target.value)}>
                <option value="">None</option>
                {GetSignature.map((s) => <option key={s._id} value={s._id}>{s.signatureName || "Signature"}</option>)}
              </select>
              {signature?.signatureImage && <img className="de-sig" src={signature.signatureImage} alt="Selected signature" />}
            </div>

            <div className="de-actions">
              {/* most people want to send it right away, so that is the main button */}
              <button className="ac-btn ac-btn-primary" data-guide="save-invoice" onClick={() => save(true)} disabled={saving}>
                <i className="fa-brands fa-whatsapp" /> {saving ? "Saving…" : "Save & send"}
              </button>
              <button className="ac-btn ac-btn-ghost" onClick={() => save(false)} disabled={saving}>
                {id ? "Save changes" : `Save ${cfg.label.toLowerCase()} only`}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* mobile bottom bar */}
      <div className="de-bar">
        <div><small>Total</small><b>{formatINR(calc.total)}</b></div>
        <button className="ac-btn ac-btn-primary" onClick={() => save(true)} disabled={saving}>{saving ? "Saving…" : "Save & send"}</button>
      </div>

      <SmartFillModal open={smartOpen} onClose={() => setSmartOpen(false)} onApply={applyDraft} />

      <Modal
        open={!!quickCustomer}
        onClose={() => setQuickCustomer(null)}
        title="Add customer"
        footer={<><button className="ac-btn ac-btn-ghost" onClick={() => setQuickCustomer(null)}>Cancel</button><button className="ac-btn ac-btn-primary" onClick={saveQuickCustomer}>Add customer</button></>}
      >
        {quickCustomer && (
          <div className="ac-form-grid">
            <div className="ac-field span-2"><label htmlFor="qc-name">Name *</label><input id="qc-name" className="ac-input" autoFocus value={quickCustomer.name} onChange={(e) => setQuickCustomer({ ...quickCustomer, name: e.target.value })} /></div>
            <div className="ac-field"><label htmlFor="qc-phone">Mobile</label><input id="qc-phone" className="ac-input" inputMode="numeric" maxLength={10} value={quickCustomer.phone} onChange={(e) => setQuickCustomer({ ...quickCustomer, phone: e.target.value })} /></div>
            <div className="ac-field"><label htmlFor="qc-email">Email</label><input id="qc-email" className="ac-input" type="email" value={quickCustomer.email} onChange={(e) => setQuickCustomer({ ...quickCustomer, email: e.target.value })} /></div>
            <div className="ac-field span-2"><label htmlFor="qc-gst">GSTIN</label><input id="qc-gst" className="ac-input" maxLength={15} style={{ textTransform: "uppercase" }} value={quickCustomer.gstNumber} onChange={(e) => setQuickCustomer({ ...quickCustomer, gstNumber: e.target.value.toUpperCase() })} /></div>
          </div>
        )}
      </Modal>

      <ShareModal
        open={!!sharing}
        onClose={() => { setSharing(null); navigate(cfg.listPath); }}
        kind={isInvoice ? "invoice" : "document"}
        item={sharing}
        label={cfg.label}
      />
    </div>
  );
};

export default DocumentEditor;

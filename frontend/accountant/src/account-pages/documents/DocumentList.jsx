import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./documents.css";
import { Context } from "../../context/Context";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import ShareModal from "./ShareModal";
import { DOCS } from "./docConfig";
import { STATUS_META, apiError, authHeaders, downloadCSV, downloadPDF, formatDate, formatINR, formatINRWhole } from "../../utils/format";
import { isPlanError } from "../../utils/planBus";

/** List page for quotations, proforma invoices, challans, credit notes and returns. */
const DocumentList = ({ type }) => {
  const cfg = DOCS[type];
  const { API_URL, loadAllData } = useContext(Context);
  const navigate = useNavigate();

  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [menuId, setMenuId] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [sharing, setSharing] = useState(null);
  const [confirm, setConfirm] = useState(null);   // { kind: 'cancel'|'delete'|'convert', doc, to }
  const [busy, setBusy] = useState(false);
  const menuRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await axios.get(`${API_URL}/documents/list`, { ...authHeaders(), params: { type } });
      setDocs(data.documents || []);
    } catch (err) {
      setError(apiError(err, `Could not load ${cfg.plural.toLowerCase()}`));
    } finally {
      setLoading(false);
    }
  }, [API_URL, type, cfg.plural]);

  useEffect(() => { setPage(1); setTab("all"); setSearch(""); load(); }, [load]);

  // close the row menu when clicking elsewhere
  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuId(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const statusOf = (d) => d.displayStatus || d.status;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((d) => {
      if (tab !== "all" && statusOf(d) !== tab) return false;
      if (!q) return true;
      return [d.docNumber, d.customer?.name, d.refInvoice?.invoiceNumber].some((v) => (v || "").toLowerCase().includes(q));
    });
  }, [docs, search, tab]);

  const tabs = useMemo(() => {
    const keys = [...new Set(docs.map(statusOf))];
    return ["all", ...keys];
  }, [docs]);
  const counts = useMemo(() => {
    const c = { all: docs.length };
    docs.forEach((d) => { c[statusOf(d)] = (c[statusOf(d)] || 0) + 1; });
    return c;
  }, [docs]);

  const live = filtered.filter((d) => !["cancelled", "rejected"].includes(d.status));
  const total = live.reduce((s, d) => s + (d.totalAmount || 0), 0);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * pageSize, current * pageSize);

  // ---------- actions ----------
  const pdf = async (d) => {
    try {
      await downloadPDF(axios, `${API_URL}/documents/pdf/${d._id}`, `${cfg.label}-${d.docNumber.replace(/\//g, "-")}.pdf`);
    } catch (e) { toast.error(e.message); }
  };

  const setStatus = async (d, status) => {
    setMenuId(null);
    try {
      await axios.patch(`${API_URL}/documents/status/${d._id}`, { status }, authHeaders());
      toast.success(`Marked as ${STATUS_META[status]?.label || status}`);
      load();
      if (type === "creditnote" || type === "salesreturn") loadAllData();
    } catch (err) { toast.error(apiError(err)); }
  };

  const runConfirm = async () => {
    setBusy(true);
    const { kind, doc, to } = confirm;
    try {
      if (kind === "convert") {
        const { data } = await axios.post(`${API_URL}/documents/convert/${doc._id}`, { to }, authHeaders());
        toast.success(`Created ${DOCS[to].label} ${data.number}`);
        await loadAllData();
        setConfirm(null);
        navigate(DOCS[to].listPath);
        return;
      }
      if (kind === "delete") {
        await axios.delete(`${API_URL}/documents/delete/${doc._id}`, authHeaders());
        toast.success("Draft deleted");
      } else {
        await axios.patch(`${API_URL}/documents/status/${doc._id}`, { status: "cancelled" }, authHeaders());
        toast.success(`${cfg.label} cancelled`);
        if (type === "creditnote" || type === "salesreturn") await loadAllData();
      }
      setConfirm(null);
      load();
    } catch (err) {
      if (!isPlanError(err)) toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const exportCSV = () => {
    if (!filtered.length) return toast.info("Nothing to export");
    downloadCSV(`${type}-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Number", "Date", cfg.dueLabel || "Valid until", "Customer", "Taxable", "CGST", "SGST", "IGST", "Total", "Status"],
      ...filtered.map((d) => [d.docNumber, formatDate(d.date), d.validUntil ? formatDate(d.validUntil) : "", d.customer?.name, d.subTotal, d.cgst, d.sgst, d.igst, d.totalAmount, statusOf(d)]),
    ]);
  };

  const editable = (d) => !["converted", "cancelled"].includes(d.status) && !["creditnote", "salesreturn"].includes(d.type);
  const finalState = (d) => ["converted", "cancelled"].includes(d.status);

  return (
    <div className="dl">
      <div className="ac-page-head">
        <div>
          <h1>{cfg.plural}</h1>
          <p>{cfg.blurb}</p>
        </div>
        <div className="ac-actions">
          <button className="ac-btn ac-btn-ghost" onClick={exportCSV}><i className="fa-solid fa-file-csv" /> Export</button>
          <Link to={cfg.createPath} className="ac-btn ac-btn-primary"><i className="fa-solid fa-plus" /> New {cfg.label.toLowerCase()}</Link>
        </div>
      </div>

      <div className="dl-stats">
        <div className="ac-card"><span>{cfg.plural}</span><b>{filtered.length}</b></div>
        <div className="ac-card"><span>Total value</span><b>{formatINRWhole(total)}</b></div>
        <div className="ac-card"><span>{type === "quotation" ? "Awaiting reply" : type === "challan" ? "Not yet invoiced" : "Open"}</span><b>{docs.filter((d) => ["draft", "sent", "dispatched", "delivered"].includes(d.status)).length}</b></div>
      </div>

      <div className="ac-card dl-panel">
        <div className="ac-search">
          <i className="fa-solid fa-magnifying-glass" />
          <input className="ac-input" placeholder={`Search by number or customer`} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>

        {tabs.length > 2 && (
          <div className="ac-tabs">
            {tabs.map((t) => (
              <button key={t} className={`ac-tab ${tab === t ? "active" : ""}`} onClick={() => { setTab(t); setPage(1); }}>
                {t === "all" ? "All" : STATUS_META[t]?.label || t}<small>{counts[t] || 0}</small>
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="ac-skel" style={{ height: 220 }} />
        ) : error ? (
          <div className="ac-empty">
            <i className="fa-solid fa-triangle-exclamation" />
            <strong>Couldn't load {cfg.plural.toLowerCase()}</strong>
            <p>{error}</p>
            <button className="ac-btn ac-btn-primary" style={{ marginTop: 12 }} onClick={load}>Try again</button>
          </div>
        ) : (
          <div className="ac-table-wrap">
            <table className="ac-table stack">
              <thead>
                <tr>
                  <th>Number</th><th>Customer</th><th>Date</th>
                  {cfg.dueLabel && <th>{cfg.dueLabel}</th>}
                  {cfg.needsInvoice && <th>Invoice</th>}
                  <th className="num">Amount</th><th>Status</th><th />
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr><td colSpan="8">
                    <div className="ac-empty">
                      <i className={`fa-solid ${cfg.icon}`} />
                      <strong>{docs.length ? "Nothing matches your search" : `No ${cfg.plural.toLowerCase()} yet`}</strong>
                      <p>{docs.length ? "Try a different keyword or status." : `Create your first ${cfg.label.toLowerCase()} in under a minute.`}</p>
                      {!docs.length && <Link to={cfg.createPath} className="ac-btn ac-btn-primary" style={{ marginTop: 12 }}>New {cfg.label.toLowerCase()}</Link>}
                    </div>
                  </td></tr>
                ) : rows.map((d) => (
                  <tr key={d._id} className={["cancelled", "rejected"].includes(d.status) ? "is-cancelled" : ""}>
                    <td data-label="Number" className="strong">{d.docNumber}</td>
                    <td data-label="Customer">{d.customer?.name || "—"}</td>
                    <td data-label="Date">{formatDate(d.date)}</td>
                    {cfg.dueLabel && <td data-label={cfg.dueLabel}>{formatDate(d.validUntil)}</td>}
                    {cfg.needsInvoice && <td data-label="Invoice">{d.refInvoice?.invoiceNumber || "—"}</td>}
                    <td data-label="Amount" className="num strong">{formatINR(d.totalAmount)}</td>
                    <td data-label="Status">
                      <StatusBadge status={statusOf(d)} />
                      {d.convertedTo?.number && <span className="sub">→ {d.convertedTo.number}</span>}
                    </td>
                    <td className="act">
                      <div className="ac-row-actions">
                        <button className="ac-icon-btn" title="View" onClick={() => setViewing(d)}><i className="fa-regular fa-eye" /></button>
                        <button className="ac-icon-btn" title="Share" onClick={() => setSharing(d)}><i className="fa-solid fa-share-nodes" /></button>
                        <button className="ac-icon-btn" title="Download PDF" onClick={() => pdf(d)}><i className="fa-solid fa-download" /></button>
                        <div className="dl-menu" ref={menuId === d._id ? menuRef : null}>
                          <button className="ac-icon-btn" title="More" onClick={() => setMenuId(menuId === d._id ? null : d._id)}><i className="fa-solid fa-ellipsis-vertical" /></button>
                          {menuId === d._id && (
                            <div className="dl-pop">
                              {editable(d) && <button onClick={() => navigate(`${cfg.listPath}/edit/${d._id}`)}><i className="fa-solid fa-pen" /> Edit</button>}
                              {!finalState(d) && cfg.convertTo.map((to) => (
                                <button key={to} onClick={() => { setMenuId(null); setConfirm({ kind: "convert", doc: d, to }); }}>
                                  <i className="fa-solid fa-right-left" /> Convert to {DOCS[to].label}
                                </button>
                              ))}
                              {!finalState(d) && cfg.statuses.filter((s) => s !== d.status && s !== "draft").map((s) => (
                                <button key={s} onClick={() => setStatus(d, s)}><i className="fa-solid fa-flag" /> Mark as {STATUS_META[s]?.label || s}</button>
                              ))}
                              {type === "quotation" && !finalState(d) && d.status !== "rejected" && (
                                <button onClick={() => setStatus(d, "rejected")}><i className="fa-solid fa-thumbs-down" /> Mark as Rejected</button>
                              )}
                              {!finalState(d) && <hr />}
                              {d.status === "draft" && <button className="danger" onClick={() => { setMenuId(null); setConfirm({ kind: "delete", doc: d }); }}><i className="fa-solid fa-trash" /> Delete draft</button>}
                              {!finalState(d) && d.status !== "draft" && <button className="danger" onClick={() => { setMenuId(null); setConfirm({ kind: "cancel", doc: d }); }}><i className="fa-solid fa-ban" /> Cancel</button>}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && filtered.length > pageSize && (
          <div className="ac-pager">
            <span>Page {current} of {pages}</span>
            <div className="ac-pager-btns">
              <button disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Previous page"><i className="fa-solid fa-chevron-left" /></button>
              <button disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="Next page"><i className="fa-solid fa-chevron-right" /></button>
            </div>
          </div>
        )}
      </div>

      {/* view */}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing ? `${cfg.label} ${viewing.docNumber}` : ""}
        width={680}
        footer={viewing && (
          <>
            <button className="ac-btn ac-btn-ghost" onClick={() => { const d = viewing; setViewing(null); setSharing(d); }}><i className="fa-solid fa-share-nodes" /> Share</button>
            <button className="ac-btn ac-btn-primary" onClick={() => pdf(viewing)}><i className="fa-solid fa-download" /> Download PDF</button>
          </>
        )}
      >
        {viewing && (
          <>
            <dl className="ac-kv">
              <div><dt>Customer</dt><dd>{viewing.customer?.name}</dd></div>
              <div><dt>Status</dt><dd><StatusBadge status={statusOf(viewing)} /></dd></div>
              <div><dt>{cfg.dateLabel}</dt><dd>{formatDate(viewing.date)}</dd></div>
              {cfg.dueLabel && <div><dt>{cfg.dueLabel}</dt><dd>{formatDate(viewing.validUntil)}</dd></div>}
              {viewing.refInvoice?.invoiceNumber && <div><dt>Against invoice</dt><dd>{viewing.refInvoice.invoiceNumber}</dd></div>}
              {viewing.reason && <div><dt>Reason</dt><dd>{viewing.reason}</dd></div>}
              {viewing.vehicleNo && <div><dt>Vehicle</dt><dd>{viewing.vehicleNo}</dd></div>}
              {viewing.transporter && <div><dt>Transporter</dt><dd>{viewing.transporter}</dd></div>}
            </dl>
            <div className="ac-table-wrap">
              <table className="ac-table" style={{ minWidth: 480 }}>
                <thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Rate</th><th className="num">GST</th><th className="num">Total</th></tr></thead>
                <tbody>
                  {(viewing.items || []).map((it) => (
                    <tr key={it._id}>
                      <td className="strong">{it.name}{it.hsnCode && <span className="sub">HSN {it.hsnCode}</span>}</td>
                      <td className="num">{it.quantity}</td><td className="num">{formatINR(it.price)}</td>
                      <td className="num">{it.gstRate}%</td><td className="num strong">{formatINR(it.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="inv-totals">
              <div><span>Taxable value</span><b>{formatINR(viewing.subTotal)}</b></div>
              {viewing.igst > 0
                ? <div><span>IGST</span><b>{formatINR(viewing.igst)}</b></div>
                : <><div><span>CGST</span><b>{formatINR(viewing.cgst)}</b></div><div><span>SGST</span><b>{formatINR(viewing.sgst)}</b></div></>}
              {viewing.additionalCharges > 0 && <div><span>Additional charges</span><b>{formatINR(viewing.additionalCharges)}</b></div>}
              <div className="grand"><span>Total</span><b>{formatINR(viewing.totalAmount)}</b></div>
            </div>
          </>
        )}
      </Modal>

      {/* confirm */}
      <Modal
        open={!!confirm}
        onClose={() => !busy && setConfirm(null)}
        title={confirm?.kind === "convert" ? `Convert to ${confirm ? DOCS[confirm.to].label : ""}?` : confirm?.kind === "delete" ? "Delete this draft?" : `Cancel this ${cfg.label.toLowerCase()}?`}
        width={460}
        footer={
          <>
            <button className="ac-btn ac-btn-ghost" onClick={() => setConfirm(null)} disabled={busy}>Back</button>
            <button className={`ac-btn ${confirm?.kind === "convert" ? "ac-btn-primary" : "ac-btn-danger"}`} onClick={runConfirm} disabled={busy}>
              {busy ? "Working…" : confirm?.kind === "convert" ? "Convert" : confirm?.kind === "delete" ? "Delete" : "Cancel it"}
            </button>
          </>
        }
      >
        {confirm && (
          <p className="inv-hint">
            {confirm.kind === "convert" && <>A new {DOCS[confirm.to].label.toLowerCase()} will be created from <b>{confirm.doc.docNumber}</b> with the same customer and items, and this {cfg.label.toLowerCase()} will be marked as converted.</>}
            {confirm.kind === "delete" && <><b>{confirm.doc.docNumber}</b> will be permanently deleted.</>}
            {confirm.kind === "cancel" && <><b>{confirm.doc.docNumber}</b> will be marked cancelled and kept on record.{["creditnote", "salesreturn"].includes(type) && " Any adjustment made to the invoice will be reversed."}</>}
          </p>
        )}
      </Modal>

      <ShareModal open={!!sharing} onClose={() => setSharing(null)} kind="document" item={sharing} label={cfg.label} />
    </div>
  );
};

export default DocumentList;

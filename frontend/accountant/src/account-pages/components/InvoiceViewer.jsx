import React, { useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./InvoiceViewer.css";
import { STATUS_META, formatDate, formatINR } from "../../utils/format";
import { assests } from "../../assets/assests";
import { Context } from "../../context/Context";
import { UPI_RE, upiLink, useQr } from "../../utils/upi";

/*
 * "View invoice": the document feeds out of a printer slot, like a receipt being printed.
 * Download PDF is on the paper, Print and Share sit below it, and Ctrl+P / Cmd+P prints just the paper.
 *
 * It takes one plain object (build it with fromInvoice / fromDocument below):
 *   { kind, number, status, company, customer, billedGst, dates: [[label, value]], placeOfSupply,
 *     items: [{ name, sub, total }], totals: [[label, value, className?]], note }
 */

const two = (n) => String(n).padStart(2, "0");

/** An invoice record from /invoice/getinvoice */
export const fromInvoice = (inv) => ({
  kind: "Invoice",
  number: inv.invoiceNumber,
  status: inv.displayStatus || "unpaid",
  company: inv.company?.name,
  companyId: inv.company?.companyId,
  payable: inv.balance,
  customer: inv.customer?.name,
  customerPhone: inv.customer?.phone,
  billedGst: inv.customer?.customerGst,
  dates: [["Date", formatDate(inv.date || inv.createdAt)], ["Due", inv.dueDate ? formatDate(inv.dueDate) : ""]],
  placeOfSupply: inv.placeOfSupply,
  items: (inv.items || []).map((it) => ({
    name: it.name,
    sub: `${it.quantity} × ${formatINR(it.price)} · GST ${it.gstRate || 0}%${it.hsnCode ? ` · HSN ${it.hsnCode}` : ""}`,
    total: it.total,
  })),
  totals: [
    ["Taxable value", inv.subTotal],
    ...(inv.igst > 0 ? [["IGST", inv.igst]] : [["CGST", inv.cgst], ["SGST", inv.sgst]]),
    ...(inv.additionalCharges > 0 ? [["Additional charges", inv.additionalCharges]] : []),
    ["Total", inv.totalAmount, "grand"],
    ["Received", inv.paidAmount, "green"],
    ["Balance due", inv.balance, "strong"],
  ],
  payments: (inv.payments || []).map((p) => `${formatDate(p.date)} · ${p.method}${p.note ? ` · ${p.note}` : ""} · ${formatINR(p.amount)}`),
});

/** A quotation, credit note, challan... from /documents. `cfg` is its entry in the document config. */
export const fromDocument = (d, cfg) => ({
  kind: cfg.label,
  number: d.docNumber,
  status: d.displayStatus || d.status,
  company: d.company?.name,
  customer: d.customer?.name,
  customerPhone: d.customer?.phone,
  billedGst: d.customer?.customerGst,
  dates: [[cfg.dateLabel, formatDate(d.date)], ...(cfg.dueLabel ? [[cfg.dueLabel, d.validUntil ? formatDate(d.validUntil) : ""]] : [])],
  placeOfSupply: d.placeOfSupply,
  refs: [
    d.refInvoice?.invoiceNumber && ["Against invoice", d.refInvoice.invoiceNumber],
    d.reason && ["Reason", d.reason],
    d.vehicleNo && ["Vehicle", d.vehicleNo],
    d.transporter && ["Transporter", d.transporter],
  ].filter(Boolean),
  items: (d.items || []).map((it) => ({
    name: it.name,
    sub: `${it.quantity} × ${formatINR(it.price)} · GST ${it.gstRate || 0}%${it.hsnCode ? ` · HSN ${it.hsnCode}` : ""}`,
    total: it.total,
  })),
  totals: [
    ["Taxable value", d.subTotal],
    ...(d.igst > 0 ? [["IGST", d.igst]] : [["CGST", d.cgst], ["SGST", d.sgst]]),
    ...(d.additionalCharges > 0 ? [["Additional charges", d.additionalCharges]] : []),
    ["Total", d.totalAmount, "grand"],
  ],
});

const InvoiceViewer = ({ open, doc, onClose, onDownload, onShare }) => {
  const [run, setRun] = useState(0);            // bumping it prints the paper again
  const closeRef = useRef(null);
  const { companyList } = useContext(Context);
  // scan-to-pay: a UPI QR for what is still owed, using the UPI ID saved on the company
  const payCompany = (companyList || []).find((c) => c._id === doc?.companyId);
  const upiId = UPI_RE.test(payCompany?.upiId || "") ? payCompany.upiId : "";
  const payable = Number(doc?.payable) || 0;
  const payQr = useQr(upiId && payable > 0 ? upiLink({ upiId, name: payCompany.bankAccountName || payCompany.compnayName, amount: payable, note: doc.number }) : "");
  const isPaid = doc?.kind === "Invoice" && doc?.status === "paid";
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  // each time it opens, the paper is printed from the start
  useEffect(() => { if (open) setRun((n) => n + 1); }, [open, doc?.number]);

  // while it is open: page behind does not scroll, Esc closes, Ctrl/Cmd+P prints only the paper
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("iv-open");
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") { e.preventDefault(); window.print(); }
    };
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.body.classList.remove("iv-open");
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || !doc) return null;
  const meta = STATUS_META[doc.status] || { label: doc.status || "", tone: "grey" };
  const upper = doc.kind.toUpperCase();

  return createPortal(
    <div className="iv-portal" role="dialog" aria-modal="true" aria-label={`${doc.kind} ${doc.number}`}>
      <div className="iv-stage" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
        <button ref={closeRef} type="button" className="iv-close" onClick={onClose} aria-label="Close"><i className="fa-solid fa-xmark" /></button>

        <div className="iv-machine">
          <div className="iv-slot" aria-hidden="true"><span /></div>

          <div className="iv-feed">
            <article className="iv-paper" key={run}>
              <img className="iv-mark" src={assests.logo} alt="" aria-hidden="true" />
              <h2 className="iv-brand">{doc.company || "Your business"}</h2>
              <div className="iv-script">your {doc.kind.toLowerCase()}</div>

              <div className="iv-dots" />
              <div className="iv-row"><span>{upper} NO. {doc.number}</span><span className={`iv-tag ${meta.tone}`}>{meta.label}</span></div>
              {doc.dates.filter(([, v]) => v).map(([k, v]) => <div className="iv-row" key={k}><span>{k.toUpperCase()}</span><span>{v}</span></div>)}
              <div className="iv-row"><span>BILLED TO</span><span className="iv-r">{doc.customer || "—"}</span></div>
              {doc.customerPhone && <div className="iv-row"><span>PHONE</span><span className="iv-r">{doc.customerPhone}</span></div>}
              {doc.billedGst && <div className="iv-row"><span>GSTIN</span><span>{doc.billedGst}</span></div>}
              {doc.placeOfSupply && <div className="iv-row"><span>SUPPLY</span><span className="iv-r">{doc.placeOfSupply}</span></div>}
              {(doc.refs || []).map(([k, v]) => <div className="iv-row" key={k}><span>{k.toUpperCase()}</span><span className="iv-r">{v}</span></div>)}

              <div className="iv-dots" />
              <div className="iv-row iv-head"><span>ITEM / QTY</span><span>AMOUNT</span></div>
              {doc.items.length === 0 && <div className="iv-empty">No items</div>}
              {doc.items.map((it, i) => (
                <div className="iv-item" key={i}>
                  <span className="iv-n">{two(i + 1)}</span>
                  <div><b>{it.name}</b><small>{it.sub}</small></div>
                  <span className="iv-amt">{formatINR(it.total)}</span>
                </div>
              ))}

              <div className="iv-dots" />
              {doc.totals.map(([label, value, cls]) => (
                <div className={`iv-row iv-sum ${cls || ""}`} key={label}><span>{label}</span><span>{formatINR(value)}</span></div>
              ))}

              {doc.payments?.length > 0 && (
                <>
                  <div className="iv-dots" />
                  <div className="iv-row iv-head"><span>PAYMENTS</span></div>
                  {doc.payments.map((p, i) => <div className="iv-pay" key={i}>{p}</div>)}
                </>
              )}

              {payQr && (
                <div className="iv-pay-qr">
                  <img src={payQr} alt={`UPI QR code to pay ${formatINR(payable)}`} />
                  <b>Scan to pay {formatINR(payable)}</b>
                  <small>Any UPI app · {upiId}</small>
                </div>
              )}
              {isPaid && <div className="iv-paid-stamp">PAID</div>}

              <button type="button" className="iv-pill" onClick={onDownload}><i className="fa-solid fa-download" /> Download PDF</button>
              <div className="iv-thanks">Thank you for your business</div>
              <span className="iv-zig" aria-hidden="true" />
            </article>
          </div>
        </div>

        <div className="iv-actions">
          <button type="button" onClick={() => setRun((n) => n + 1)}><i className="fa-solid fa-rotate-right" /> Replay print</button>
          <button type="button" onClick={() => window.print()}><i className="fa-solid fa-print" /> Print <kbd>{isMac ? "⌘" : "Ctrl"} P</kbd></button>
          {onShare && <button type="button" onClick={onShare}><i className="fa-solid fa-share-nodes" /> Share</button>}
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default InvoiceViewer;

import React, { useContext, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import "./SharedDocument.css";
import { Context } from "../../context/Context";
import { assests } from "../../assets/assests";
import { formatDate, formatINR, saveBlob, STATUS_META } from "../../utils/format";
import { startDownloadAnim } from "../../utils/downloadAnim";

/**
 * Public page a customer lands on from a WhatsApp / email link.
 * No login: the unguessable token in the URL is the key.
 */
const SharedDocument = () => {
  const { token } = useParams();
  const { API_URL } = useContext(Context);
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API_URL}/public/doc/${token}`)
      .then((r) => { setDoc(r.data.document); document.title = `${r.data.document.label} ${r.data.document.number}`; })
      .catch((e) => setError(e.response?.data?.message || "This link could not be opened."))
      .finally(() => setLoading(false));
    // a shared page should never be indexed
    const meta = document.createElement("meta");
    meta.name = "robots"; meta.content = "noindex,nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [API_URL, token]);

  const pdfUrl = `${API_URL}/public/doc/${token}/pdf`;
  // Download PDF: play the animation while the file is made, and fall back to the plain link if that fails
  const download = async (e) => {
    e.preventDefault();
    const name = `${doc.label}-${String(doc.number).replace(/\//g, "-")}.pdf`;
    const anim = startDownloadAnim(name);
    try {
      const res = await axios.get(pdfUrl, { responseType: "blob" });
      saveBlob(res.data, name);
      anim.done(name);
    } catch {
      anim.fail();
      window.location.href = pdfUrl;
    }
  };
  const tone = doc ? (STATUS_META[doc.status]?.tone || "grey") : "grey";

  return (
    <div className="sd">
      <header className="sd-top">
        <img src={assests.logo} width="64" height="64" alt="Bookwisely" />
        {doc && <a className="sd-btn" href={pdfUrl} onClick={download}><i className="fa-solid fa-download" /> Download PDF</a>}
      </header>

      <main className="sd-main">
        {loading && <div className="sd-card sd-skel" />}

        {!loading && error && (
          <div className="sd-card sd-error">
            <i className="fa-solid fa-link-slash" />
            <h1>Link not available</h1>
            <p>{error}</p>
            <p className="sd-sub">Please ask the sender for a new link.</p>
          </div>
        )}

        {doc && (
          <article className="sd-card">
            <div className="sd-head">
              <div>
                <span className="sd-kind">{doc.label}</span>
                <h1>{doc.number}</h1>
              </div>
              <span className={`sd-badge ${tone}`}>{STATUS_META[doc.status]?.label || doc.status}</span>
            </div>

            <div className="sd-parties">
              <div>
                <small>From</small>
                {doc.company.logo && <img className="sd-logo" src={doc.company.logo} alt="" />}
                <b>{doc.company.name}</b>
                <p>{doc.company.address}</p>
                {doc.company.gst && <p>GSTIN {doc.company.gst}</p>}
                {(doc.company.phone || doc.company.email) && <p>{[doc.company.phone, doc.company.email].filter(Boolean).join(" · ")}</p>}
              </div>
              <div>
                <small>Billed to</small>
                <b>{doc.customer.name}</b>
                <p>{doc.customer.address}</p>
                {doc.customer.gst && <p>GSTIN {doc.customer.gst}</p>}
              </div>
              <div>
                <small>Details</small>
                <p>Date: <b>{formatDate(doc.date)}</b></p>
                {doc.dueDate && doc.dueLabel && <p>{doc.dueLabel}: <b>{formatDate(doc.dueDate)}</b></p>}
                {doc.placeOfSupply && <p>Place of supply: <b>{doc.placeOfSupply}</b></p>}
                {doc.refInvoiceNumber && <p>Against invoice: <b>{doc.refInvoiceNumber}</b></p>}
              </div>
            </div>

            <div className="sd-table-wrap">
              <table>
                <thead><tr><th>#</th><th>Item</th><th className="r">Qty</th><th className="r">Rate</th><th className="r">GST</th><th className="r">Amount</th></tr></thead>
                <tbody>
                  {doc.items.map((it, i) => (
                    <tr key={i}>
                      <td data-label="#">{i + 1}</td>
                      <td data-label="Item"><b>{it.name}</b>{it.hsnCode && <small>HSN {it.hsnCode}</small>}</td>
                      <td data-label="Qty" className="r">{it.quantity}{it.unit ? ` ${it.unit}` : ""}</td>
                      <td data-label="Rate" className="r">{formatINR(it.price)}</td>
                      <td data-label="GST" className="r">{it.gstRate}%</td>
                      <td data-label="Amount" className="r"><b>{formatINR(it.total)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="sd-totals">
              <div><span>Taxable value</span><b>{formatINR(doc.subTotal)}</b></div>
              {doc.igst > 0
                ? <div><span>IGST</span><b>{formatINR(doc.igst)}</b></div>
                : <><div><span>CGST</span><b>{formatINR(doc.cgst)}</b></div><div><span>SGST</span><b>{formatINR(doc.sgst)}</b></div></>}
              {doc.additionalCharges > 0 && <div><span>Additional charges</span><b>{formatINR(doc.additionalCharges)}</b></div>}
              <div className="grand"><span>Total</span><b>{formatINR(doc.totalAmount)}</b></div>
              {doc.type === "invoice" && doc.paidAmount > 0 && <div><span>Paid</span><b className="green">{formatINR(doc.paidAmount)}</b></div>}
              {doc.type === "invoice" && <div className="due"><span>Balance due</span><b>{formatINR(doc.balance)}</b></div>}
            </div>

            {doc.pay && (
              <div className="sd-pay">
                <h3><i className="fa-solid fa-indian-rupee-sign" /> Pay {formatINR(doc.pay.amount)}</h3>
                <div className="sd-pay-body">
                  {doc.pay.qr && (
                    <div className="sd-qr">
                      <img src={doc.pay.qr} alt="UPI QR code" />
                      <small>Scan with any UPI app</small>
                    </div>
                  )}
                  <div className="sd-pay-info">
                    {doc.pay.link && <a className="sd-btn sd-upi" href={doc.pay.link}><i className="fa-solid fa-mobile-screen" /> Pay with UPI app</a>}
                    {doc.pay.upiId && <p><span>UPI ID</span><b>{doc.pay.upiId}</b></p>}
                    {doc.pay.bank && (
                      <>
                        <p><span>Account name</span><b>{doc.pay.bank.name}</b></p>
                        {doc.pay.bank.bank && <p><span>Bank</span><b>{doc.pay.bank.bank}{doc.pay.bank.branch ? `, ${doc.pay.bank.branch}` : ''}</b></p>}
                        <p><span>Account no.</span><b>{doc.pay.bank.account}</b></p>
                        <p><span>IFSC</span><b>{doc.pay.bank.ifsc}</b></p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {(doc.reason || doc.notes || doc.terms) && (
              <div className="sd-notes">
                {doc.reason && <p><b>Reason:</b> {doc.reason}</p>}
                {doc.notes && <p><b>Note:</b> {doc.notes}</p>}
                {doc.terms && <p><b>Terms:</b> {doc.terms}</p>}
              </div>
            )}

            <a className="sd-btn sd-btn-big" href={pdfUrl} onClick={download}><i className="fa-solid fa-download" /> Download PDF</a>
          </article>
        )}

        <p className="sd-foot">Sent with Bookwisely · GST invoicing for Indian businesses</p>
      </main>
    </div>
  );
};

export default SharedDocument;

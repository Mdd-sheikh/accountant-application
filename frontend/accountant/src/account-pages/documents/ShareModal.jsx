import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import Modal from "../components/Modal";
import { Context } from "../../context/Context";
import { apiError, authHeaders, formatINR } from "../../utils/format";

// "98765 43210" / "+91 98765-43210" / "9876543210"  ->  "919876543210"
const toWhatsAppNumber = (raw) => {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return digits.length >= 11 ? digits : "";
};

/**
 * Share any invoice / document: creates a private link, then offers
 * WhatsApp, Facebook, Telegram, X, LinkedIn, email, SMS, copy and the phone's
 * own share sheet (which can attach the PDF itself).
 *
 * props: kind = "invoice" | "document", item = the record, label = "Invoice" ...
 */
const ShareModal = ({ open, onClose, kind, item, label }) => {
  const { API_URL } = React.useContext(Context);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sharingFile, setSharingFile] = useState(false);
  const [mailReady, setMailReady] = useState(null);       // null = unknown
  const [mailing, setMailing] = useState("");
  const [noLink, setNoLink] = useState(false);          // server could not create a link

  const base = kind === "invoice" ? "invoice" : "documents";
  const number = item ? (item.invoiceNumber || item.docNumber) : "";
  const link = token ? `${window.location.origin}/d/${token}` : "";

  // create (or reuse) the link whenever the modal opens for a record
  useEffect(() => {
    if (!open || !item) return;
    setToken("");
    setNoLink(false);
    setPhone(item.customer?.phone || "");
    setEmail(item.customer?.customerEmail || "");
    setLoading(true);
    axios.post(`${API_URL}/${base}/share/${item._id}`, {}, authHeaders())
      .then((res) => setToken(res.data.token))
      .catch((err) => { setNoLink(true); toast.warn(`${apiError(err, "Could not create a link")} You can still send the details as a message.`); })
      .finally(() => setLoading(false));
  }, [open, item?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  // can the server send email?
  useEffect(() => {
    if (!open) return;
    axios.get(`${API_URL}/email/status`, authHeaders())
      .then((r) => setMailReady(!!r.data.configured))
      .catch(() => setMailReady(false));
  }, [open, API_URL]);

  // default message — editable by the user
  useEffect(() => {
    if (!item || (!link && !noLink)) return;
    const who = item.customer?.name ? `Hello ${item.customer.name},\n` : "Hello,\n";
    const from = item.company?.name ? ` from ${item.company.name}` : "";
    setMessage(`${who}Here is your ${label} ${number}${from} for ${formatINR(item.totalAmount)}.${link ? `\n\nView or download: ${link}` : ""}`);
  }, [item, link, noLink, label, number]);

  const wa = toWhatsAppNumber(phone);
  const text = encodeURIComponent(message);
  const url = encodeURIComponent(link);

  const targets = useMemo(() => [
    { key: "whatsapp", name: "WhatsApp", icon: "fa-brands fa-whatsapp", color: "#25d366", href: `https://wa.me/${wa}?text=${text}` },
    ...(link ? [{ key: "facebook", name: "Facebook", icon: "fa-brands fa-facebook-f", color: "#1877f2", href: `https://www.facebook.com/sharer/sharer.php?u=${url}` }] : []),
    { key: "telegram", name: "Telegram", icon: "fa-brands fa-telegram", color: "#229ed9", href: `https://t.me/share/url?url=${url}&text=${text}` },
    { key: "x", name: "X", icon: "fa-brands fa-x-twitter", color: "#111", href: `https://twitter.com/intent/tweet?text=${text}` },
    ...(link ? [{ key: "linkedin", name: "LinkedIn", icon: "fa-brands fa-linkedin-in", color: "#0a66c2", href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}` }] : []),
    { key: "email", name: "Email", icon: "fa-solid fa-envelope", color: "#ea4335", href: `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`${label} ${number}`)}&body=${text}` },
    { key: "sms", name: "SMS", icon: "fa-solid fa-comment-sms", color: "#12c98e", href: `sms:${String(phone).replace(/\D/g, "")}?&body=${text}` },
  ], [wa, text, url, email, phone, label, number]);

  const open_ = (t) => {
    if (!link && !noLink) return;
    if (t.key === "email" || t.key === "sms") window.location.href = t.href;
    else window.open(t.href, "_blank", "noopener,noreferrer");
  };

  const copy = async (value, done) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(done);
    } catch {
      toast.error("Copy failed — select the text and copy it manually");
    }
  };

  // phones: open the system share sheet
  const nativeShare = async () => {
    try {
      await navigator.share({ title: `${label} ${number}`, text: message, url: link });
    } catch (e) {
      if (e?.name !== "AbortError") toast.error("Sharing was not possible on this device");
    }
  };

  // phones: attach the actual PDF to WhatsApp / Gmail / Drive …
  const shareFile = async () => {
    setSharingFile(true);
    try {
      const pdfUrl = kind === "invoice"
        ? `${API_URL}/invoice/get/invoicepdf/${item._id}`
        : `${API_URL}/documents/pdf/${item._id}`;
      const res = await axios.get(pdfUrl, { ...authHeaders(), responseType: "blob" });
      const file = new File([res.data], `${label}-${String(number).replace(/\//g, "-")}.pdf`, { type: "application/pdf" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${label} ${number}`, text: message });
      } else {
        toast.info("Your browser can't attach files. Share the link instead.");
      }
    } catch (e) {
      if (e?.name !== "AbortError") toast.error("Could not share the PDF");
    } finally {
      setSharingFile(false);
    }
  };

  const disableLink = async () => {
    try {
      await axios.delete(`${API_URL}/${base}/share/${item._id}`, authHeaders());
      toast.success("Link disabled — it no longer opens");
      setToken("");
      onClose();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const sendMail = async (template) => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return toast.error("Enter the customer's email address first");
    setMailing(template);
    try {
      const { data } = await axios.post(`${API_URL}/email/send`, {
        kind, id: item._id, to: email.trim(), template, baseUrl: window.location.origin,
        // a typed message is sent as-is; the default text is left to the server so reminders read correctly
        message: template === "reminder" ? undefined : message.split("\n\nView or download:")[0].replace(/^Hello[^\n]*\n/, ""),
      }, authHeaders());
      toast.success(data.message);
    } catch (err) {
      toast.error(apiError(err, "Could not send the email"));
    } finally { setMailing(""); }
  };

  const canNative = typeof navigator !== "undefined" && !!navigator.share;
  const canFiles = typeof navigator !== "undefined" && !!navigator.canShare;

  return (
    <Modal open={open} onClose={onClose} title={`Share ${label} ${number || ""}`} width={560}>
      {loading && <div className="ac-skel" style={{ height: 120 }} />}

      {!loading && (link || noLink) && (
        <>
          {noLink && (
            <p className="sh-note" style={{ color: "#8a5a10", background: "#fff3df", padding: "10px 12px", borderRadius: 10 }}>
              The online link isn't available because the server needs updating. WhatsApp, SMS and email below still send the details as a text message.
            </p>
          )}
          {link && (
            <div className="sh-link">
              <input className="ac-input" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Share link" />
              <button className="ac-btn ac-btn-primary" onClick={() => copy(link, "Link copied")}><i className="fa-regular fa-copy" /> Copy</button>
            </div>
          )}

          <div className="ac-form-grid">
            <div className="ac-field">
              <label htmlFor="sh-phone">Customer mobile (WhatsApp / SMS)</label>
              <input id="sh-phone" className="ac-input" inputMode="tel" placeholder="98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="ac-field">
              <label htmlFor="sh-email">Customer email</label>
              <input id="sh-email" type="email" className="ac-input" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="ac-field span-2">
              <label htmlFor="sh-msg">Message</label>
              <textarea id="sh-msg" className="ac-textarea" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
            </div>
          </div>

          <div className="sh-grid">
            {targets.map((t) => (
              <button key={t.key} className="sh-btn" onClick={() => open_(t)} title={`Share on ${t.name}`}>
                <span style={{ background: t.color }}><i className={t.icon} /></span>
                {t.name}
              </button>
            ))}
            <button className="sh-btn" onClick={() => copy(message, "Message copied")} title="Copy message">
              <span style={{ background: "#6b7390" }}><i className="fa-regular fa-clone" /></span>
              Copy text
            </button>
          </div>

          <div className="sh-mail">
            <div>
              <b><i className="fa-solid fa-paper-plane" /> Send by email</b>
              <small>{mailReady === false ? "Email sending isn't set up on the server yet — use WhatsApp or the link instead." : "Sent from Bookwise with the PDF attached."}</small>
            </div>
            <div className="sh-mail-btns">
              <button className="ac-btn ac-btn-primary ac-btn-sm" onClick={() => sendMail("send")} disabled={!mailReady || !!mailing}>
                {mailing === "send" ? "Sending…" : `Email ${label.toLowerCase()}`}
              </button>
              {kind === "invoice" && item?.balance > 0 && (
                <button className="ac-btn ac-btn-ghost ac-btn-sm" onClick={() => sendMail("reminder")} disabled={!mailReady || !!mailing}>
                  <i className="fa-solid fa-bell" /> {mailing === "reminder" ? "Sending…" : "Send reminder"}
                </button>
              )}
            </div>
          </div>

          {(canNative || canFiles) && (
            <div className="sh-native">
              {canFiles && (
                <button className="ac-btn ac-btn-primary" onClick={shareFile} disabled={sharingFile}>
                  <i className="fa-solid fa-paperclip" /> {sharingFile ? "Preparing PDF…" : "Share PDF file"}
                </button>
              )}
              {canNative && (
                <button className="ac-btn ac-btn-ghost" onClick={nativeShare}>
                  <i className="fa-solid fa-share-nodes" /> More apps…
                </button>
              )}
            </div>
          )}

          <p className="sh-note">
            {link && (
              <>
                Anyone with this link can view and download this {label.toLowerCase()}. No login is needed.
                {" "}<button className="sh-off" onClick={disableLink}>Turn the link off</button>
              </>
            )}
          </p>
        </>
      )}
    </Modal>
  );
};

export default ShareModal;

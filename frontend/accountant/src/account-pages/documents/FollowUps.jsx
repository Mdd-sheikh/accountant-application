import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import Modal from "../components/Modal";
import { Context } from "../../context/Context";
import { apiError, authHeaders, formatDate, formatINR } from "../../utils/format";

// "98765 43210" / "+91 98765-43210" / "9876543210"  ->  "919876543210"
const waNumber = (raw) => {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length === 10) return `91${d}`;
  if (d.length === 12 && d.startsWith("91")) return d;
  return d.length >= 11 ? d : "";
};

const whenText = (left) => {
  if (left < 0) return `${-left} day${left === -1 ? "" : "s"} overdue`;
  if (left === 0) return "due today";
  return `due in ${left} day${left === 1 ? "" : "s"}`;
};

// the message that opens in WhatsApp, ready to send
const reminderText = (it, origin = window.location.origin) => {
  const hi = it.customerName ? `Hello ${it.customerName},` : "Hello,";
  const from = it.companyName ? ` from ${it.companyName}` : "";
  const state = it.daysLeft < 0
    ? `was due on ${formatDate(it.dueDate)} (${-it.daysLeft} day${it.daysLeft === -1 ? "" : "s"} ago)`
    : it.daysLeft === 0 ? "is due today" : `is due on ${formatDate(it.dueDate)}`;
  return `${hi}\nA gentle reminder: invoice ${it.invoiceNumber}${from} for ${formatINR(it.balance)} ${state}.\n\nView and pay: ${origin}/d/${it.shareToken}\n\nThank you!`;
};

/**
 * "Who should I chase today?" — every overdue or soon-due invoice with a one-tap WhatsApp button.
 * The owner just taps; the message and link are already filled in.
 */
const FollowUps = ({ open, onClose, onChanged }) => {
  const { API_URL } = useContext(Context);
  const [items, setItems] = useState(null);
  const [total, setTotal] = useState(0);
  const [mailing, setMailing] = useState("");
  const [mailReady, setMailReady] = useState(false);
  const [done, setDone] = useState({});               // ids the owner already tapped in this session

  useEffect(() => {
    if (!open) return;
    setItems(null); setDone({});
    axios.get(`${API_URL}/invoice/followups`, authHeaders())
      .then(({ data }) => { setItems(data.items); setTotal(data.overdueTotal); onChanged?.(data.items.length); })
      .catch((err) => { setItems([]); toast.error(apiError(err, "Could not load follow-ups")); });
    axios.get(`${API_URL}/email/status`, authHeaders()).then((r) => setMailReady(!!r.data.configured)).catch(() => setMailReady(false));
  }, [open, API_URL]); // eslint-disable-line react-hooks/exhaustive-deps

  const sendWhatsApp = (it) => {
    const num = waNumber(it.phone);
    if (!num) return toast.error(`No valid mobile number saved for ${it.customerName || "this customer"}. Add one on the Parties page.`);
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(reminderText(it))}`, "_blank", "noopener,noreferrer");
    setDone((d) => ({ ...d, [it._id]: true }));
  };

  const sendEmail = async (it) => {
    if (!it.email) return toast.error("No email saved for this customer");
    setMailing(it._id);
    try {
      const { data } = await axios.post(`${API_URL}/email/send`, {
        kind: "invoice", id: it._id, to: it.email, template: "reminder", baseUrl: window.location.origin,
      }, authHeaders());
      toast.success(data.message);
      setDone((d) => ({ ...d, [it._id]: true }));
    } catch (err) { toast.error(apiError(err, "Could not send the email")); } finally { setMailing(""); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Follow-ups: who to chase" width={640}>
      {items === null ? <div className="ac-skel" style={{ height: 140 }} /> : items.length === 0 ? (
        <div className="ac-empty"><i className="fa-solid fa-circle-check" /><strong>You're all caught up</strong><p>Nothing is overdue or due in the next few days.</p></div>
      ) : (
        <>
          <p className="fu-sum">
            <b>{items.length}</b> invoice{items.length === 1 ? "" : "s"} need attention
            {total > 0 && <> · <b className="fu-red">{formatINR(total)}</b> overdue</>}
          </p>
          <ul className="fu-list">
            {items.map((it) => (
              <li key={it._id} className={`${it.daysLeft < 0 ? "late" : it.daysLeft === 0 ? "today" : "fu-soon"}${done[it._id] ? " done" : ""}`}>
                <div className="fu-main">
                  <b>{it.customerName || "Customer"}</b>
                  <small>{it.invoiceNumber} · {whenText(it.daysLeft)}{it.remindersSent > 0 ? ` · ${it.remindersSent} reminder${it.remindersSent === 1 ? "" : "s"} sent` : ""}</small>
                </div>
                <b className="fu-amt">{formatINR(it.balance)}</b>
                <div className="fu-act">
                  <button className="ac-btn ac-btn-sm fu-wa" onClick={() => sendWhatsApp(it)} title="Open WhatsApp with the message ready">
                    <i className="fa-brands fa-whatsapp" /> {done[it._id] ? "Sent" : "WhatsApp"}
                  </button>
                  {mailReady && it.email && (
                    <button className="ac-icon-btn" title="Email a reminder" onClick={() => sendEmail(it)} disabled={mailing === it._id}>
                      <i className={`fa-solid ${mailing === it._id ? "fa-spinner fa-spin" : "fa-envelope"}`} />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <p className="sh-note">WhatsApp opens with the message and the invoice link already filled in. Just press send.</p>
        </>
      )}
    </Modal>
  );
};

export default FollowUps;

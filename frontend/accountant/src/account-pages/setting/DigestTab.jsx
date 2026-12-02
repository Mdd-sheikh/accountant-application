import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Context } from "../../context/Context";
import { apiError, authHeaders, formatINR } from "../../utils/format";

// "98765 43210" -> "919876543210" (empty if it isn't a mobile number)
const waNumber = (raw) => {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.length === 10) return `91${d}`;
  return d.length === 12 && d.startsWith("91") ? d : "";
};

/** Today's one-glance summary of the business, with a one-tap WhatsApp copy and an optional morning email. */
const DigestTab = ({ API_URL, isOwner }) => {
  const { userinformation } = useContext(Context);
  const [digest, setDigest] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    axios.get(`${API_URL}/dashboard/digest`, authHeaders())
      .then(({ data }) => setDigest(data))
      .catch((err) => setError(apiError(err, "Could not load your summary")));
  }, [API_URL]);

  const toggleEmail = async (on) => {
    setBusy(true);
    try {
      await axios.put(`${API_URL}/dashboard/digest`, { email: on }, authHeaders());
      setDigest((d) => ({ ...d, email: on }));
      toast.success(on ? "You'll get this by email every morning" : "Morning email turned off");
    } catch (err) { toast.error(apiError(err)); } finally { setBusy(false); }
  };

  const sendWhatsApp = () => {
    const to = waNumber(userinformation?.phone);
    window.open(`https://wa.me/${to}?text=${encodeURIComponent(digest.text)}`, "_blank", "noopener,noreferrer");
  };

  const d = digest?.data;
  return (
    <section className="ac-card st-card">
      <h2>Daily summary</h2>
      <p className="st-sub">How your business stands this morning, without opening any report.</p>

      {error ? <div className="ac-empty"><i className="fa-solid fa-triangle-exclamation" /><strong>{error}</strong></div> : !digest ? <div className="ac-skel" style={{ height: 160 }} /> : (
        <>
          <div className="dg-stats">
            <div><span>Received yesterday</span><b>{formatINR(d.received)}</b></div>
            <div><span>Still to collect</span><b>{formatINR(d.outstanding)}</b></div>
            <div className={d.overdueCount ? "warn" : ""}><span>Overdue</span><b>{formatINR(d.overdueTotal)}</b></div>
            <div><span>Due today</span><b>{d.dueToday}</b></div>
          </div>

          <pre className="dg-text">{digest.text}</pre>

          <div className="st-actions st-actions-split">
            <button type="button" className="ac-btn ac-btn-primary" style={{ background: "#485EB0", borderColor: "#485EB0" }} onClick={sendWhatsApp}>
              <i className="fa-brands fa-whatsapp" /> Send to my WhatsApp
            </button>
          </div>

          {isOwner && (
            <div className="dg-email">
              <div>
                <b>Email me this every morning</b>
                <small>{digest.mailReady ? "Arrives around 8 am. Skipped if you have nothing to report." : "Email isn't set up on the server yet, so this can't be sent."}</small>
              </div>
              <label className="co-switch">
                <input type="checkbox" checked={!!digest.email} disabled={busy || !digest.mailReady} onChange={(e) => toggleEmail(e.target.checked)} />
                <span aria-hidden="true" />
                <b>{digest.email ? "On" : "Off"}</b>
              </label>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default DigestTab;

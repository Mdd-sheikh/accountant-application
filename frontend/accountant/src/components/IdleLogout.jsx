import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Context } from "../context/Context";
import { IDLE_WARN_SECONDS, getIdleMinutes, idleLabel } from "../utils/idleSettings";
import "./IdleLogout.css";

/**
 * Signs this device out after a quiet spell, if the person chose that in Settings, Security.
 * A warning with a countdown comes first, so nobody loses work by stepping away for a moment.
 * Activity is shared between tabs (through localStorage), and a laptop that slept past the limit is signed out on wake.
 * Signing out in one tab signs out the other tabs of this browser too.
 */
const ACTIVITY = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click", "wheel"];
const STAMP = "bw_last_active";

const IdleLogout = () => {
  const navigate = useNavigate();
  const { setInvoices, setUserCustomerData, setItems, setCompanyList, setGetSignature, setUserinformation } = useContext(Context);
  const [minutes, setMinutes] = useState(getIdleMinutes);
  const [left, setLeft] = useState(null);                 // seconds until sign-out while the warning shows
  const last = useRef(Date.now());
  const warning = useRef(false);

  // follow the setting live (this tab through our own event, other tabs through "storage")
  useEffect(() => {
    const read = () => setMinutes(getIdleMinutes());
    window.addEventListener("bw-idle-changed", read);
    window.addEventListener("storage", read);
    return () => { window.removeEventListener("bw-idle-changed", read); window.removeEventListener("storage", read); };
  }, []);

  const leave = useCallback((message) => {
    localStorage.removeItem("token");
    try { localStorage.removeItem(STAMP); } catch { /* ignore */ }
    // clear cached data so the next person never sees it
    setInvoices([]); setUserCustomerData([]); setItems([]); setCompanyList([]); setGetSignature([]); setUserinformation({});
    if (message) toast.info(message, { autoClose: 9000 });
    navigate("/");
  }, [navigate, setInvoices, setUserCustomerData, setItems, setCompanyList, setGetSignature, setUserinformation]);

  // signed out in another tab: follow it
  useEffect(() => {
    const onStorage = (e) => { if (e.key === "token" && !e.newValue) navigate("/"); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [navigate]);

  useEffect(() => {
    if (!minutes) { setLeft(null); warning.current = false; return undefined; }
    const limit = minutes * 60000;

    const mark = () => {
      if (warning.current) return;                         // once the warning is up, only its buttons count
      const now = Date.now();
      if (now - last.current < 1000) return;
      last.current = now;
      try { localStorage.setItem(STAMP, String(now)); } catch { /* ignore */ }
    };
    const check = () => {
      let stored = 0;
      try { stored = parseInt(localStorage.getItem(STAMP) || "0", 10) || 0; } catch { /* ignore */ }
      const idle = Date.now() - Math.max(last.current, stored);
      if (idle >= limit) { warning.current = false; setLeft(null); leave(`You were signed out after ${idleLabel(minutes)} of inactivity, to keep your books private.`); return; }
      if (idle >= limit - IDLE_WARN_SECONDS * 1000) { warning.current = true; setLeft(Math.ceil((limit - idle) / 1000)); }
      else { warning.current = false; setLeft(null); }
    };

    last.current = Date.now();
    try { localStorage.setItem(STAMP, String(last.current)); } catch { /* ignore */ }
    ACTIVITY.forEach((ev) => window.addEventListener(ev, mark, { passive: true }));
    document.addEventListener("visibilitychange", check);
    const timer = setInterval(check, 1000);
    return () => {
      ACTIVITY.forEach((ev) => window.removeEventListener(ev, mark));
      document.removeEventListener("visibilitychange", check);
      clearInterval(timer);
    };
  }, [minutes, leave]);

  if (!minutes || left === null) return null;

  const stay = () => {
    last.current = Date.now();
    try { localStorage.setItem(STAMP, String(last.current)); } catch { /* ignore */ }
    warning.current = false;
    setLeft(null);
  };

  return (
    <div className="idl-back" role="alertdialog" aria-modal="true" aria-labelledby="idl-title" aria-describedby="idl-text">
      <div className="idl-card">
        <span className="idl-ico" aria-hidden="true"><i className="fa-solid fa-user-lock" /></span>
        <h2 id="idl-title">Still there?</h2>
        <p id="idl-text">For your privacy you will be signed out in <b>{left}</b> second{left === 1 ? "" : "s"} because this device has been quiet.</p>
        <div className="idl-actions">
          <button type="button" className="idl-primary" onClick={stay} autoFocus>Stay signed in</button>
          <button type="button" className="idl-ghost" onClick={() => leave("You were signed out.")}>Sign out now</button>
        </div>
      </div>
    </div>
  );
};

export default IdleLogout;

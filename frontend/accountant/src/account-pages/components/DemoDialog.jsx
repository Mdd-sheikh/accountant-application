import React, { useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { Context } from "../../context/Context";
import { apiError, authHeaders, formatINR } from "../../utils/format";
import { DEMO_CREATED_EVENT, DEMO_HINT_KEY, KINDS, OPEN_DEMO_EVENT, matchKind } from "../../utils/guideEvents";
import "./DemoDialog.css";

const Recognition = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const LANGS = [{ code: "en-IN", label: "EN" }, { code: "hi-IN", label: "हिं" }];

/**
 * "Try it with demo data": say or pick what kind of business you run, and one tap creates a sample customer,
 * items and invoice. Then it asks where to send the invoice and points at the Share button.
 */
const DemoDialog = () => {
  const { API_URL, loadAllData, invoices, userinformation } = useContext(Context);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState("choose");           // choose | working | send
  const [kind, setKind] = useState("");
  const [heard, setHeard] = useState("");
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState("en-IN");
  const [micError, setMicError] = useState("");
  const [made, setMade] = useState(null);                 // the demo invoice
  const [busy, setBusy] = useState(false);
  const rec = useRef(null);

  useEffect(() => {
    const show = () => {
      // the demo can be tried once; after that, go straight to a real invoice
      if (invoices.some((i) => i.isDemo) || userinformation?.demoUsedAt) { toast.info("You've already tried the demo. Let's create your real invoice."); navigate("/503/invoice/create"); return; }
      setStage("choose"); setKind(""); setHeard(""); setMicError(""); setMade(null); setOpen(true); };
    window.addEventListener(OPEN_DEMO_EVENT, show);
    return () => window.removeEventListener(OPEN_DEMO_EVENT, show);
  }, [invoices, userinformation?.demoUsedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (!open) rec.current?.abort?.(); }, [open]);
  useEffect(() => () => rec.current?.abort?.(), []);

  const close = () => { if (!busy) { rec.current?.abort?.(); setListening(false); setOpen(false); } };

  // ---- speak: "I run a mobile shop" ----
  const startMic = () => {
    if (!Recognition) return;
    setMicError("");
    const r = new Recognition();
    r.lang = lang; r.interimResults = true; r.maxAlternatives = 1;
    let finalText = "";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t; else interim += t;
      }
      const said = (finalText + interim).trim();
      setHeard(said);
      const k = matchKind(said);
      if (k) setKind(k);
    };
    r.onerror = (e) => setMicError(e.error === "not-allowed" || e.error === "service-not-allowed"
      ? "Microphone access is blocked. Pick your business below instead."
      : e.error === "no-speech" ? "I didn't hear anything. Tap the mic and try again." : "Voice didn't work this time. Pick your business below.");
    r.onend = () => {
      setListening(false);
      if (finalText.trim() && !matchKind(finalText)) setMicError("I couldn't tell the business type from that. Pick the closest one below.");
    };
    rec.current = r;
    try { r.start(); setListening(true); } catch { setListening(false); }
  };

  const create = async () => {
    setBusy(true); setStage("working");
    try {
      const { data } = await axios.post(`${API_URL}/user/demo`, { type: kind || "Shop / retail" }, authHeaders());
      if (data.already) {                                  // tried before: on to the real thing
        await loadAllData();
        toast.info("You've already tried the demo. Let's create your real invoice.");
        setOpen(false); navigate("/503/invoice/create");
        return;
      }
      await loadAllData();
      setMade(data.invoice);
      setStage("send");
      window.dispatchEvent(new Event(DEMO_CREATED_EVENT));
    } catch (err) {
      toast.error(apiError(err, "Could not create the demo"));
      setStage("choose");
    } finally { setBusy(false); }
  };

  // where do you want to send it? -> show the invoice list with the Share button glowing
  const goSend = (choice) => {
    try { sessionStorage.setItem(DEMO_HINT_KEY, choice); } catch { /* the hint just won't show */ }
    setOpen(false);
    navigate(`/503/invoice?q=${encodeURIComponent(made?.invoiceNumber || "DEMO")}`);
  };

  if (!open) return null;

  return createPortal(
    <div className="dm-backdrop" role="dialog" aria-modal="true" aria-label="Try Bookwisely with demo data" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="dm-card">
        {stage !== "working" && <button type="button" className="dm-x" onClick={close} aria-label="Close"><i className="fa-solid fa-xmark" /></button>}

        {stage === "choose" && (
          <>
            <div className="dm-hero"><i className="fa-solid fa-flask-vial" /></div>
            <h2>Try Bookwisely with demo data</h2>
            <p className="dm-lead">Tell us what you do and we'll set up a sample customer, items and a ready invoice in one tap. You can send it to yourself and delete it all afterwards.</p>

            {Recognition && (
              <div className={`dm-voice${listening ? " live" : ""}`}>
                <button type="button" className="dm-mic" onClick={listening ? () => rec.current?.stop() : startMic} aria-label={listening ? "Stop listening" : "Say what your business does"}>
                  <i className={`fa-solid ${listening ? "fa-stop" : "fa-microphone"}`} />
                </button>
                <div className="dm-say">
                  <b>{listening ? "Listening… speak now" : "Tap and say what you do"}</b>
                  <span>{heard ? `“${heard}”` : "For example: “I run a mobile shop” or “main restaurant chalata hoon”"}</span>
                </div>
                <button type="button" className="dm-lang" disabled={listening} onClick={() => setLang((l) => (l === "en-IN" ? "hi-IN" : "en-IN"))} aria-label="Voice language">
                  {LANGS.find((l) => l.code === lang).label}
                </button>
              </div>
            )}
            {micError && <p className="dm-err" role="alert">{micError}</p>}

            <div className="dm-kinds">
              {KINDS.map((k) => (
                <button key={k.key} type="button" className={kind === k.key ? "on" : ""} onClick={() => setKind(k.key)} aria-pressed={kind === k.key}>
                  <i className={`fa-solid ${k.icon}`} /> {k.key}
                </button>
              ))}
            </div>

            <button type="button" className="dm-primary" onClick={create} disabled={!kind || busy}>
              <i className="fa-solid fa-wand-magic-sparkles" /> Add demo account
            </button>
            <p className="dm-fine">Adds 1 customer, 3 items and 1 invoice, all marked “sample”. Your real invoice numbers are not affected.</p>
          </>
        )}

        {stage === "working" && (
          <div className="dm-working">
            <span className="dm-spin" />
            <h2>Setting up your demo…</h2>
            <p>Adding a customer, items and an invoice.</p>
          </div>
        )}

        {stage === "send" && made && (
          <>
            <div className="dm-hero ok"><i className="fa-solid fa-circle-check" /></div>
            <h2>Your demo is ready 🎉</h2>
            <div className="dm-made">
              <span><i className="fa-solid fa-file-invoice" /> Invoice <b>{made.invoiceNumber}</b></span>
              <span>{formatINR(made.totalAmount)}</span>
            </div>
            <p className="dm-lead"><b>Where do you want to send it?</b> Pick one, and we'll show you the Share button to press.</p>
            <div className="dm-where">
              <button type="button" onClick={() => goSend("whatsapp")}><i className="fa-brands fa-whatsapp" style={{ color: "#485EB0" }} /> WhatsApp</button>
              <button type="button" onClick={() => goSend("email")}><i className="fa-solid fa-envelope" style={{ color: "#485EB0" }} /> Email</button>
              <button type="button" onClick={() => goSend("look")}><i className="fa-solid fa-eye" style={{ color: "#485EB0" }} /> Just let me look</button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
};

export default DemoDialog;

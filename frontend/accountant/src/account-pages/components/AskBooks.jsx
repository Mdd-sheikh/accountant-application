import React, { useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import Modal from "./Modal";
import "./AskBooks.css";
import { Context } from "../../context/Context";
import { apiError, authHeaders } from "../../utils/format";

const FALLBACK = ["Who owes me the most?", "How much did I bill this month?", "What is overdue?", "What did I spend this month?", "Who are my best customers?", "How much GST do I owe this month?"];

const CARDS = [
  { q: "Who owes me the most?", icon: "fa-hand-holding-dollar" },
  { q: "How much did I bill this month?", icon: "fa-file-invoice" },
  { q: "What is overdue?", icon: "fa-clock" },
  { q: "What did I spend this month?", icon: "fa-receipt" },
  { q: "Who are my best customers?", icon: "fa-ranking-star" },
  { q: "How much GST do I owe this month?", icon: "fa-percent" },
];

// bold the rupee amounts inside a line
const withAmounts = (line) => line.split(/(₹\s?[\d,]+(?:\.\d+)?)/g).map((part, i) => (/^₹/.test(part) ? <b key={i} className="ask-amt">{part}</b> : part));

// "line one\n• item\n2. item" -> paragraphs and a tidy list
const Rich = ({ text }) => {
  const blocks = [];
  String(text).split("\n").forEach((raw) => {
    const line = raw.trim();
    if (!line) return;
    const item = line.match(/^(?:[•\-*]|\d+[.)])\s+(.*)$/);
    const last = blocks[blocks.length - 1];
    if (item) { if (last?.list) last.items.push(item[1]); else blocks.push({ list: true, items: [item[1]] }); }
    else blocks.push({ text: line });
  });
  return blocks.map((b, i) => (b.list
    ? <ul key={i} className="ask-ul">{b.items.map((t, k) => <li key={k}>{withAmounts(t)}</li>)}</ul>
    : <p key={i} className="ask-p">{withAmounts(b.text)}</p>));
};

const Recognition = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
const LANGS = [{ code: "en-IN", label: "EN" }, { code: "hi-IN", label: "हिं" }];

/** Ask the books a question by typing or by voice, and get a short answer (which can be read aloud). */
const AskBooks = ({ open, onClose }) => {
  const { API_URL } = useContext(Context);
  const [thread, setThread] = useState([]);          // [{ from: "me" | "bot", text, error? }]
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [chips, setChips] = useState(FALLBACK);
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState("en-IN");
  const [micError, setMicError] = useState("");
  const [speaking, setSpeaking] = useState(-1);
  const end = useRef(null);
  const rec = useRef(null);

  useEffect(() => {
    if (!open) return;
    axios.get(`${API_URL}/smart/ask/suggestions`, authHeaders()).then((r) => r.data.suggestions?.length && setChips(r.data.suggestions)).catch(() => {});
  }, [open, API_URL]);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [thread, busy]);

  // stop listening / talking when the dialog closes
  useEffect(() => {
    if (open) return undefined;
    rec.current?.abort?.();
    if (canSpeak) window.speechSynthesis.cancel();
    setListening(false); setSpeaking(-1); setMicError("");
    return undefined;
  }, [open]);
  useEffect(() => () => { rec.current?.abort?.(); if (canSpeak) window.speechSynthesis.cancel(); }, []);

  const ask = async (text) => {
    const question = String(text ?? q).trim();
    if (question.length < 3 || busy) return;
    setQ("");
    setThread((t) => [...t, { from: "me", text: question }]);
    setBusy(true);
    try {
      const { data } = await axios.post(`${API_URL}/smart/ask`, { question }, authHeaders());
      setThread((t) => [...t, { from: "bot", text: data.answer }]);
      if (data.suggestions?.length) setChips(data.suggestions);
    } catch (err) {
      setThread((t) => [...t, { from: "bot", text: apiError(err, "I couldn't answer that right now. Please try again."), error: true }]);
    } finally { setBusy(false); }
  };

  // ---- voice in ----
  const stopMic = () => { rec.current?.stop?.(); };
  const startMic = () => {
    if (!Recognition || busy) return;
    setMicError("");
    if (canSpeak) window.speechSynthesis.cancel();
    setSpeaking(-1);
    const r = new Recognition();
    r.lang = lang;
    r.interimResults = true;
    r.maxAlternatives = 1;
    let finalText = "";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t; else interim += t;
      }
      setQ((finalText + interim).trim());
    };
    r.onerror = (e) => {
      setMicError(e.error === "not-allowed" || e.error === "service-not-allowed" ? "Microphone access is blocked. Allow it in your browser's site settings, or type your question."
        : e.error === "no-speech" ? "I didn't hear anything. Tap the mic and try again."
        : e.error === "network" ? "Voice needs an internet connection. You can still type."
        : "Voice didn't work this time. You can type your question.");
    };
    r.onend = () => {
      setListening(false);
      const said = finalText.trim();
      if (said.length >= 3) ask(said);                 // done speaking: send it, no extra tap
    };
    rec.current = r;
    try { r.start(); setListening(true); } catch { setListening(false); }
  };

  // ---- voice out ----
  const speak = (i, text) => {
    if (!canSpeak) return;
    if (speaking === i) { window.speechSynthesis.cancel(); setSpeaking(-1); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[•]/g, ""));
    u.lang = lang;
    u.onend = () => setSpeaking(-1);
    u.onerror = () => setSpeaking(-1);
    setSpeaking(i);
    window.speechSynthesis.speak(u);
  };

  // The top bar blurs its background, which would trap a "fixed" dialog inside the 66px bar,
  // so the dialog is drawn at the page root instead.
  return createPortal(
    <Modal open={open} onClose={onClose} title="Ask your books" width={560}>
      <div className="ask">
        <div className="ask-thread" aria-live="polite">
          {thread.length === 0 && (
            <>
              <div className="ask-hero">
                <div className="ask-hero-ico"><i className="fa-solid fa-wand-magic-sparkles" /></div>
                <h4>What would you like to know?</h4>
                <p>Ask about your sales, who owes you, expenses or GST. Type it{Recognition ? ", or tap the mic and just say it." : "."}</p>
              </div>
              <div className="ask-cards">
                {(chips.length ? chips : CARDS.map((c) => c.q)).slice(0, 6).map((c) => (
                  <button key={c} type="button" className="ask-card" onClick={() => ask(c)} disabled={busy}>
                    <i className={`fa-solid ${(CARDS.find((x) => x.q === c) || {}).icon || "fa-comment-dots"}`} />
                    <span>{c}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {thread.map((m, i) => (
            <div key={i} className={`ask-row ${m.from}${m.error ? " err" : ""}`}>
              <span className="ask-av" aria-hidden="true">{m.from === "me" ? "You".charAt(0) : <i className="fa-solid fa-wand-magic-sparkles" />}</span>
              <div className="ask-msg">
                {m.from === "bot" ? <Rich text={m.text} /> : m.text}
                {m.from === "bot" && !m.error && canSpeak && (
                  <button type="button" className={`ask-say${speaking === i ? " on" : ""}`} onClick={() => speak(i, m.text)} aria-label={speaking === i ? "Stop reading" : "Read aloud"}>
                    <i className={`fa-solid ${speaking === i ? "fa-stop" : "fa-volume-high"}`} /> {speaking === i ? "Stop" : "Listen"}
                  </button>
                )}
              </div>
            </div>
          ))}
          {busy && <div className="ask-row bot"><span className="ask-av" aria-hidden="true"><i className="fa-solid fa-wand-magic-sparkles" /></span><div className="ask-msg"><span className="ask-dots"><i /><i /><i /></span></div></div>}
          <div ref={end} />
        </div>

        {thread.length > 0 && (
          <div className="ask-chips">
            {chips.map((c) => <button key={c} type="button" onClick={() => ask(c)} disabled={busy}>{c}</button>)}
          </div>
        )}

        {micError && <p className="ask-err" role="alert"><i className="fa-solid fa-circle-exclamation" /> {micError}</p>}

        <form className={`ask-form${listening ? " live" : ""}`} onSubmit={(e) => { e.preventDefault(); ask(); }}>
          {Recognition && (
            <>
              <button type="button" className="ask-mic" onClick={listening ? stopMic : startMic} disabled={busy}
                aria-label={listening ? "Stop listening" : "Ask by voice"} title={listening ? "Tap to stop" : "Ask by voice"}>
                <i className={`fa-solid ${listening ? "fa-stop" : "fa-microphone"}`} />
              </button>
              <button type="button" className="ask-lang" onClick={() => setLang((l) => (l === "en-IN" ? "hi-IN" : "en-IN"))} disabled={listening}
                title="Language for voice" aria-label={`Voice language: ${lang === "en-IN" ? "English" : "Hindi"}. Tap to switch.`}>
                {LANGS.find((l) => l.code === lang).label}
              </button>
            </>
          )}
          <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} aria-label="Your question"
            placeholder={listening ? "Listening… speak now" : "Ask anything about your business"} />
          <button className="ask-send" type="submit" disabled={busy || listening || q.trim().length < 3} aria-label="Send"><i className="fa-solid fa-arrow-up" /></button>
        </form>
        <p className="ask-foot">Answers come from your own Bookwisely records.</p>
      </div>
    </Modal>,
    document.body
  );
};

export default AskBooks;

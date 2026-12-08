import React, { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import "./ArticleReader.css";

/*
 * "Listen to this article": a small popup offers to read the article aloud with Google Gemini's voice
 * (English or Hindi). The sentence being read is highlighted and the page scrolls along with it.
 * If the AI voice is unavailable it falls back to the browser's own voice for English.
 */

const BLOCKS = "p, li, h2, h3, h4, blockquote";
const NO_SPLIT = new Set(["mr", "mrs", "ms", "dr", "rs", "no", "vs", "etc", "eg", "ie", "approx", "inc", "ltd", "pvt", "st"]);
const SPEEDS = [1, 1.25, 1.5, 0.85];
const LANGS = [{ key: "en", label: "English" }, { key: "hi", label: "हिन्दी" }];
const MAX_CHARS = 1400;

// the words on the popup and the player, in the language the page is shown in
const UI = {
  en: {
    listen: "Listen", offerTitle: "Want it read aloud?", offerText: "Let AI read this article to you. It highlights each sentence and scrolls as it goes.",
    go: "Read it to me", notNow: "Not now", finished: "Finished reading", loading: "Getting the voice ready…", reading: "Reading aloud", cant: "Can't read right now", paused: "Paused",
    gemini: "Voice by Google Gemini", browser: "Browser voice", prev: "Previous paragraph", next: "Next paragraph", pause: "Pause", play: "Play", close: "Close the reader",
  },
  hi: {
    listen: "सुनें", offerTitle: "क्या मैं इसे पढ़कर सुनाऊँ?", offerText: "AI इस लेख को आपके लिए पढ़ेगा। जो वाक्य पढ़ा जा रहा है वह हाइलाइट होता है और पेज अपने आप आगे बढ़ता है।",
    go: "मुझे पढ़कर सुनाएँ", notNow: "अभी नहीं", finished: "पढ़ना पूरा हुआ", loading: "आवाज़ तैयार हो रही है…", reading: "पढ़कर सुना रहा है", cant: "अभी पढ़ नहीं सकता", paused: "रुका हुआ है",
    gemini: "आवाज़: Google Gemini", browser: "ब्राउज़र की आवाज़", prev: "पिछला पैराग्राफ़", next: "अगला पैराग्राफ़", pause: "रोकें", play: "चलाएँ", close: "रीडर बंद करें",
  },
};

// [start, end) offsets of each sentence in a block of text
const sentenceRanges = (text) => {
  const out = [];
  let start = 0;
  const re = /[.!?।]+["'”’)\]]*\s+/g;
  let m;
  while ((m = re.exec(text))) {
    const end = m.index + m[0].length;
    const before = text.slice(start, m.index).split(/\s+/).pop().toLowerCase().replace(/[^a-z]/g, "");
    const next = text.slice(end, end + 1);
    if (NO_SPLIT.has(before) || /[a-z]/.test(next)) continue;        // "Rs. 500", "e.g. this"
    out.push([start, end]); start = end;
  }
  if (start < text.length) out.push([start, text.length]);
  return out.filter(([a, b]) => text.slice(a, b).trim());
};

/**
 * Wrap every sentence of every paragraph in <span data-s="n"> (a sentence that crosses a link or bold
 * text gets several spans with the same number) and return the reading plan: chunks of up to a few
 * sentences, each one sent to the voice as a single piece.
 */
const prepare = (root) => {
  if (root.dataset.readerReady) return JSON.parse(root.dataset.readerReady);
  const sentences = [];                 // { text }
  const chunks = [];                    // { text, first, last, weights: [chars per sentence] }
  let s = 0;
  root.querySelectorAll(BLOCKS).forEach((block) => {
    if (block.querySelector(BLOCKS) || block.closest("pre, table")) return;     // only the innermost block
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    const nodes = []; let full = "";
    while (walker.nextNode()) { nodes.push({ node: walker.currentNode, from: full.length }); full += walker.currentNode.data; }
    if (!full.trim()) return;
    const ranges = sentenceRanges(full);
    // wrap from the end so earlier offsets stay valid
    const base = s;
    for (let r = ranges.length - 1; r >= 0; r--) {
      const [a, b] = ranges[r];
      for (let n = nodes.length - 1; n >= 0; n--) {
        const { node, from } = nodes[n];
        const lo = Math.max(a, from) - from, hi = Math.min(b, from + node.data.length) - from;
        if (hi <= lo) continue;
        const part = node.splitText(lo);
        part.splitText(hi - lo);
        const span = document.createElement("span");
        span.className = "rd-s"; span.dataset.s = String(base + r);
        part.parentNode.insertBefore(span, part); span.appendChild(part);
      }
    }
    // group this paragraph's sentences into chunks
    let cur = null;
    ranges.forEach(([a, b], r) => {
      const t = full.slice(a, b).replace(/\s+/g, " ").trim();
      sentences.push({ text: t });
      if (!cur || cur.text.length + t.length > MAX_CHARS) { cur = { text: "", first: base + r, last: base + r, weights: [] }; chunks.push(cur); }
      cur.text += (cur.text ? " " : "") + t; cur.last = base + r; cur.weights.push(Math.max(1, t.length));
    });
    s += ranges.length;
  });
  const plan = { sentences: sentences.length, chunks };
  root.dataset.readerReady = JSON.stringify(plan);
  return plan;
};

const ArticleReader = ({ rootRef, apiUrl, slug, ready, defaultLang }) => {
  const ui = UI[defaultLang === "hi" ? "hi" : "en"];
  const [offer, setOffer] = useState(false);          // the small popup
  const [lang, setLang] = useState(() => defaultLang || ((navigator.language || "").startsWith("hi") ? "hi" : "en"));
  const [active, setActive] = useState(false);        // player bar visible
  const [status, setStatus] = useState("idle");       // idle | loading | playing | paused | done | error
  const [speed, setSpeed] = useState(1);
  const [progress, setProgress] = useState(0);
  const [note, setNote] = useState("");

  const planRef = useRef(null);
  const audioRef = useRef(null);
  const cache = useRef(new Map());                    // `${lang}:${chunk}` -> Promise<objectURL>
  const run = useRef(0);                              // bumps whenever playback is restarted, to ignore stale callbacks
  const chunkRef = useRef(0);
  const speedRef = useRef(1);
  const langRef = useRef(lang);
  const useBrowser = useRef(false);
  const utter = useRef(null);

  // ---- highlight + scroll ----
  const mark = useCallback((n) => {
    const root = rootRef.current; if (!root) return;
    root.querySelectorAll(".rd-s.on").forEach((e) => e.classList.remove("on"));
    const spans = root.querySelectorAll(`.rd-s[data-s="${n}"]`);
    spans.forEach((e) => e.classList.add("on"));
    const el = spans[0]; if (!el) return;
    const r = el.getBoundingClientRect();
    const h = window.innerHeight;
    // keep the sentence in the comfortable middle of the screen (the player bar covers the bottom)
    if (r.top < h * 0.18 || r.bottom > h * 0.62) window.scrollTo({ top: window.scrollY + r.top - h * 0.3, behavior: "smooth" });
  }, [rootRef]);

  const clearMark = useCallback(() => rootRef.current?.querySelectorAll(".rd-s.on").forEach((e) => e.classList.remove("on")), [rootRef]);

  // ---- audio from the server ----
  const fetchChunk = useCallback((i, lg) => {
    const k = `${lg}:${i}`;
    if (!cache.current.has(k)) {
      const p = axios.post(`${apiUrl}/public/blog/${encodeURIComponent(slug)}/speak`, { text: planRef.current.chunks[i].text, lang: lg }, { responseType: "blob", timeout: 120000 })
        .then(({ data }) => URL.createObjectURL(data))
        .catch((e) => { cache.current.delete(k); throw e; });
      cache.current.set(k, p);
    }
    return cache.current.get(k);
  }, [apiUrl, slug]);

  const stopAll = useCallback(() => {
    run.current += 1;
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
  }, []);

  // ---- browser voice (English only, used when the AI voice is not available) ----
  const speakBrowser = useCallback((fromSentence, token) => {
    const plan = planRef.current;
    const synth = window.speechSynthesis;
    if (!synth) { setStatus("error"); setNote("Read-aloud isn't supported in this browser."); return; }
    // sentence numbers line up with the chunk order because chunks are built from the same sentences
    const flat = []; plan.chunks.forEach((c) => { const parts = c.text.split(/(?<=[.!?।])\s+(?=[^a-z\s])/); parts.forEach((t, k) => flat.push({ t, s: Math.min(c.first + k, c.last) })); });
    const go = (idx) => {
      if (run.current !== token) return;
      if (idx >= flat.length) { setStatus("done"); clearMark(); return; }
      const u = new SpeechSynthesisUtterance(flat[idx].t);
      u.lang = "en-IN"; u.rate = speedRef.current;
      u.onstart = () => { if (run.current === token) { mark(flat[idx].s); setProgress(flat[idx].s / plan.sentences); setStatus("playing"); } };
      u.onend = () => go(idx + 1);
      u.onerror = (e) => { if (e.error !== "canceled" && e.error !== "interrupted") { setStatus("error"); setNote("The browser voice stopped."); } };
      utter.current = u; synth.speak(u);
    };
    const start = Math.max(0, flat.findIndex((f) => f.s >= fromSentence));
    go(start);
  }, [mark, clearMark]);

  // ---- play chunk i with the AI voice ----
  const playChunk = useCallback(async (i, token) => {
    const plan = planRef.current;
    if (run.current !== token) return;
    if (i >= plan.chunks.length) { setStatus("done"); setProgress(1); clearMark(); return; }
    chunkRef.current = i;
    setStatus("loading");
    const lg = langRef.current;
    let url, fail;
    // Google's AI can be busy for a moment: try the paragraph a few times before giving up
    for (let attempt = 1; attempt <= 3 && !url; attempt++) {
      try { url = await fetchChunk(i, lg); setNote(""); }
      catch (e) {
        fail = e;
        const http = e.response?.status;
        if (run.current !== token || http === 404 || e.response?.data?.code === "no_ai" || e.response?.data?.code === "budget") break;
        if (attempt < 3) { setNote("Google's AI is busy, trying again…"); await new Promise((r) => setTimeout(r, 3500)); if (run.current !== token) return; }
      }
    }
    if (!url) {
      const e = fail || {};
      if (run.current !== token) return;
      const code = e.response?.data?.code;
      // no key / budget used up / provider down: use the browser voice for English, otherwise explain
      if (lg === "en") { useBrowser.current = true; setNote("Using your browser's voice."); speakBrowser(plan.chunks[i].first, token); return; }
      setStatus("error");
      const http = e.response?.status;
      setNote(code === "no_ai" || code === "budget" ? "Hindi reading needs the AI voice, which isn't available right now."
        : http === 404 || !e.response ? "The read-aloud service isn't available on this server yet."
        : "Couldn't prepare the audio: Google's AI is busy. Press play to try again.");
      return;
    }
    if (run.current !== token) return;
    // warm up the next two paragraphs while this one plays
    [i + 1, i + 2].forEach((n) => { if (n < plan.chunks.length) fetchChunk(n, lg).catch(() => {}); });

    const audio = audioRef.current;
    audio.src = url; audio.playbackRate = speedRef.current;
    const c = plan.chunks[i];
    const total = c.weights.reduce((a, b) => a + b, 0);
    let current = -1;
    audio.ontimeupdate = () => {
      if (run.current !== token || !audio.duration) return;
      const t = audio.currentTime / audio.duration;
      let acc = 0, k = 0;
      for (; k < c.weights.length - 1; k++) { acc += c.weights[k] / total; if (t < acc) break; }
      if (k !== current) { current = k; mark(c.first + k); setProgress((c.first + k) / plan.sentences); }
    };
    audio.onended = () => { if (run.current === token) playChunk(i + 1, token); };
    audio.onerror = () => { if (run.current === token) { setStatus("error"); setNote("The audio couldn't be played."); } };
    try { await audio.play(); setStatus("playing"); mark(c.first); }
    catch { if (run.current === token) setStatus("paused"); }
  }, [fetchChunk, mark, clearMark, speakBrowser]);

  const start = useCallback((fromChunk = 0) => {
    const root = rootRef.current; if (!root) return;
    planRef.current = prepare(root);
    if (!planRef.current.chunks.length) return;
    stopAll();
    useBrowser.current = false; setNote(""); setActive(true); setOffer(false);
    const token = run.current;
    playChunk(fromChunk, token);
  }, [rootRef, stopAll, playChunk]);

  const toggle = () => {
    if (status === "playing") { useBrowser.current ? window.speechSynthesis.pause() : audioRef.current.pause(); setStatus("paused"); }
    else if (status === "paused") {
      if (useBrowser.current) window.speechSynthesis.resume(); else audioRef.current.play().catch(() => {});
      setStatus("playing");
    } else start(status === "done" ? 0 : chunkRef.current);
  };
  const jump = (d) => start(Math.max(0, Math.min(planRef.current.chunks.length - 1, chunkRef.current + d)));
  const close = () => { stopAll(); clearMark(); setActive(false); setStatus("idle"); setNote(""); };
  const chooseLang = (lg) => {
    setLang(lg); langRef.current = lg;
    try { localStorage.setItem("rd-lang", lg); } catch { /* optional */ }
    if (active) start(chunkRef.current);
  };
  const chooseSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(next); speedRef.current = next;
    if (audioRef.current) audioRef.current.playbackRate = next;
    if (useBrowser.current && status === "playing") start(chunkRef.current);
  };

  // offer the reader shortly after the article opens (once per article per visit)
  useEffect(() => {
    if (!ready) return undefined;
    let seen = false;
    try { seen = sessionStorage.getItem(`rd-offer:${slug}`) === "1"; } catch { /* optional */ }
    const t = seen ? null : setTimeout(() => setOffer(true), 1800);
    return () => { if (t) clearTimeout(t); };
  }, [ready, slug]);

  const dismiss = () => { setOffer(false); try { sessionStorage.setItem(`rd-offer:${slug}`, "1"); } catch { /* optional */ } };

  // leaving the article: stop talking and free the audio
  useEffect(() => {
    const urls = cache.current;
    const audio = audioRef.current;
    return () => {
      run.current += 1;
      audio?.pause();
      window.speechSynthesis?.cancel();
      urls.forEach((p) => p.then((u) => URL.revokeObjectURL(u)).catch(() => {}));
      urls.clear();
    };
  }, [slug]);

  useEffect(() => { langRef.current = lang; }, [lang]);

  if (!ready) return null;
  const playing = status === "playing", loading = status === "loading";

  return (
    <>
      <audio ref={audioRef} preload="auto" hidden />

      {/* the entry point stays on the page even after the popup is dismissed */}
      {!active && !offer && (
        <button type="button" className="rd-fab" onClick={() => start(0)} aria-label={ui.listen}>
          <i className="fa-solid fa-headphones" /> <span>{ui.listen}</span>
        </button>
      )}

      {offer && !active && (
        <div className="rd-offer" role="dialog" aria-label={ui.offerTitle}>
          <button type="button" className="rd-x" onClick={dismiss} aria-label={ui.notNow}><i className="fa-solid fa-xmark" /></button>
          <div className="rd-offer-ico"><i className="fa-solid fa-headphones" /></div>
          <div className="rd-offer-body">
            <b>{ui.offerTitle}</b>
            <p>{ui.offerText}</p>
            <div className="rd-langs" role="radiogroup" aria-label="Language">
              {LANGS.map((l) => (
                <button key={l.key} type="button" role="radio" aria-checked={lang === l.key} className={lang === l.key ? "on" : ""} onClick={() => chooseLang(l.key)}>{l.label}</button>
              ))}
            </div>
            <div className="rd-offer-act">
              <button type="button" className="rd-go" onClick={() => start(0)}><i className="fa-solid fa-play" /> {ui.go}</button>
              <button type="button" className="rd-no" onClick={dismiss}>{ui.notNow}</button>
            </div>
          </div>
        </div>
      )}

      {active && (
        <div className="rd-bar" role="region" aria-label="Article reader">
          <div className="rd-prog" aria-hidden="true"><i style={{ width: `${Math.round(progress * 100)}%` }} /></div>
          <div className="rd-row">
            <div className="rd-ctl">
              <button type="button" onClick={() => jump(-1)} aria-label={ui.prev}><i className="fa-solid fa-backward-step" /></button>
              <button type="button" className="rd-play" onClick={toggle} aria-label={playing ? ui.pause : ui.play}>
                {loading ? <i className="fa-solid fa-spinner fa-spin" /> : <i className={`fa-solid ${playing ? "fa-pause" : "fa-play"}`} />}
              </button>
              <button type="button" onClick={() => jump(1)} aria-label={ui.next}><i className="fa-solid fa-forward-step" /></button>
            </div>
            <div className="rd-info">
              <b>{status === "done" ? ui.finished : loading ? ui.loading : playing ? ui.reading : status === "error" ? ui.cant : ui.paused}</b>
              <small>{note || (useBrowser.current ? ui.browser : ui.gemini)}</small>
            </div>
            <div className="rd-opts">
              <div className="rd-langs rd-langs-sm" role="radiogroup" aria-label="Language">
                {LANGS.map((l) => (
                  <button key={l.key} type="button" role="radio" aria-checked={lang === l.key} className={lang === l.key ? "on" : ""} onClick={() => chooseLang(l.key)}>{l.label}</button>
                ))}
              </div>
              <button type="button" className="rd-speed" onClick={chooseSpeed} aria-label={`Speed ${speed}x`}>{speed}×</button>
              <button type="button" className="rd-close" onClick={close} aria-label={ui.close}><i className="fa-solid fa-xmark" /></button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ArticleReader;

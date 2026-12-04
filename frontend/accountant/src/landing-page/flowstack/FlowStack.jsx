import React, { useContext, useEffect, useRef, useState } from "react";
import { Context } from "../../context/Context";
import "./FlowStack.css";

/**
 * "Six jobs done from one message": a stack of six layered cards. As the page scrolls, each card in turn lifts out
 * of the stack, lies flat and lights up while its step is described, and a counter shows how many jobs are done.
 * On desktop, hovering a card opens it too. On phones the same scroll opening runs, with the step text in a caption under
 * the stack. For people who ask for less motion it is a still stack with the six steps listed below it.
 */

const Chat = () => (
  <div className="fs-ui">
    <div className="fs-bubble"><i /><i /></div>
    <div className="fs-chips">
      <span><i className="fa-solid fa-comment-dots" /></span>
      <span><i className="fa-solid fa-camera" /></span>
      <span><i className="fa-solid fa-microphone" /></span>
    </div>
  </div>
);

const Gst = () => (
  <div className="fs-ui fs-ui-rows">
    <div><b>Taxable</b><em>₹10,000</em></div>
    <div><b>CGST 9%</b><em>₹900</em></div>
    <div><b>SGST 9%</b><em>₹900</em></div>
    <div className="fs-sum"><b>Total</b><em>₹11,800</em></div>
  </div>
);

const Invoice = () => (
  <div className="fs-ui">
    <div className="fs-head"><span className="fs-logo">B</span><i /></div>
    <div className="fs-lines"><i /><i /><i /></div>
    <div className="fs-foot"><i /><span className="fs-pill">PDF</span></div>
  </div>
);

const Share = () => (
  <div className="fs-ui fs-share">
    <div className="fs-bubble fs-bubble-out"><i /><i /></div>
    <span className="fs-qr" />
  </div>
);

const Paid = () => (
  <div className="fs-ui">
    <div className="fs-lines"><i /><i /></div>
    <div className="fs-bar"><i /></div>
    <div className="fs-foot"><b>Part paid</b><span className="fs-pill">₹6,000</span></div>
  </div>
);

const Books = () => (
  <div className="fs-ui fs-chart">
    <i style={{ height: "38%" }} /><i style={{ height: "62%" }} /><i style={{ height: "46%" }} /><i style={{ height: "88%" }} />
  </div>
);

const STEPS = [
  { title: "Order in", text: "Paste a WhatsApp order, snap a bill or speak. Smart fill drafts it for you to check.", Face: Chat },
  { title: "GST worked out", text: "CGST and SGST, or IGST, from the place of supply, with HSN or SAC codes.", Face: Gst },
  { title: "Invoice ready", text: "A numbered PDF in your own design, with your logo and signature.", Face: Invoice },
  { title: "Shared", text: "Send the link on WhatsApp or email. Your customer can pay from the UPI QR code.", Face: Share },
  { title: "Payment tracked", text: "Part payments are recorded, and one-tap follow-ups chase the late ones.", Face: Paid },
  { title: "Books ready", text: "GSTR-1 and GSTR-3B figures, and a read-only link for your CA.", Face: Books },
];
const N = STEPS.length;

const FlowStack = () => {
  const { setShowLoginPopUp } = useContext(Context);
  const ref = useRef(null);
  const [mode, setMode] = useState("static");        // "scroll" normally, "static" for people who ask for less motion
  const [compact, setCompact] = useState(false);       // phones and small tablets: smaller stack, step text in a caption underneath
  const [pos, setPos] = useState({ active: -1, checked: false, allDone: false });
  const [hover, setHover] = useState(-1);              // the card the mouse is over (desktop)
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 899px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const decide = () => { setMode(calm.matches ? "static" : "scroll"); setCompact(narrow.matches); };
    decide();
    narrow.addEventListener("change", decide);
    calm.addEventListener("change", decide);
    return () => { narrow.removeEventListener("change", decide); calm.removeEventListener("change", decide); };
  }, []);

  useEffect(() => {
    if (mode !== "scroll") return undefined;
    const calc = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const travel = Math.max(1, r.height - window.innerHeight);
      const prog = Math.min(1, Math.max(0, -r.top / travel));
      const f = Math.min(N, (prog / 0.9) * N);                       // the last tenth of the scroll rests on "all done"
      const allDone = f >= N;
      const active = prog <= 0 || allDone ? -1 : Math.floor(f);
      const checked = active !== -1 && f - Math.floor(f) > 0.5;      // a step is ticked once it has been in the spotlight a moment
      // only update when something visible changes, so scrolling stays cheap
      setPos((p) => (p.active === active && p.checked === checked && p.allDone === allDone ? p : { active, checked, allDone }));
      // fit the stack to the screen height: the header and the counter (and on phones the caption) need room too
      const [room, stackH] = window.matchMedia("(max-width: 899px)").matches ? [400, 354] : [320, 500];
      setScale(Math.max(0.55, Math.min(1, (window.innerHeight - room) / stackH)));
    };
    window.addEventListener("scroll", calc, { passive: true });
    window.addEventListener("resize", calc);
    calc();
    return () => { window.removeEventListener("scroll", calc); window.removeEventListener("resize", calc); };
  }, [mode]);

  const finished = mode === "static" || pos.allDone;
  const isDone = (i) => finished || (pos.active !== -1 && (i < pos.active || (i === pos.active && pos.checked)));
  const done = STEPS.filter((_, i) => isDone(i)).length;
  const shown = hover >= 0 && !compact ? hover : pos.active;      // hovering a card opens it, like scrolling to it does

  return (
    <>
      <section ref={ref} id="six-jobs" className={`fs fs-${mode}${compact ? " fs-compact" : ""}`} aria-labelledby="fs-title">
        <div className="fs-stage">
          <div className="lp-container fs-top">
            <h2 id="fs-title">Six jobs done from one message.</h2>
            <p>You enter the order once. Bookwisely does everything else, from the GST to the follow-up to the books your CA reads.</p>
          </div>

          <div className="fs-world" style={{ "--s": scale }}>
            <div className="fs-stack" aria-hidden="true">
              {STEPS.map(({ Face }, i) => (
                <div key={i} className={`fs-card ${shown === i ? "is-active" : ""} ${isDone(i) ? "is-done" : ""}`} style={{ "--i": i }}
                  onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(-1)}>
                  <div className="fs-face"><Face /></div>
                  <span className="fs-tick"><i className="fa-solid fa-check" /></span>
                </div>
              ))}
            </div>

            <ol className="fs-steps">
              {STEPS.map((s, i) => (
                <li key={s.title} className={`${i % 2 ? "r" : "l"} ${shown === i ? "is-active" : ""} ${isDone(i) ? "is-done" : ""}`} style={{ "--i": i }}>
                  <span className="fs-num">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{s.title} <span className="fs-check" aria-label={isDone(i) ? "done" : undefined}><i className="fa-solid fa-check" /></span></h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
            <p className={`fs-hint ${pos.active === -1 && hover < 0 ? "on" : ""}`} aria-hidden="true">{pos.allDone ? "All six jobs are done." : "Scroll to watch the six jobs get done."}</p>
          </div>

          <p className="fs-count" aria-live="polite"><span>Done</span> <b>{done}</b> <em>/ {N}</em></p>
        </div>
      </section>

      <div className="fs-cta">
        <div className="lp-container fs-cta-row">
          <h3>Enter it once.<br />The rest follows.</h3>
          <button type="button" className="fs-btn" onClick={() => setShowLoginPopUp(true)}>Start for free</button>
        </div>
        <p className="fs-note">Smart fill is on Standard and Premium, and voice invoices are on Premium. The free plan has the GST invoice, PDF and sharing.</p>
      </div>
    </>
  );
};

export default FlowStack;

import React, { useContext, useEffect, useId, useRef, useState } from "react";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, easeInOut } from "framer-motion";
import Reveal from "../shared/Reveal";
import { Context } from "../../context/Context";
import "./InvoiceTemplates.css";

const ITEMS = [
  { name: "Blue Widget", sub: "HSN 8517 · 2 pcs", amt: "₹1,000" },
  { name: "Consulting", sub: "SAC 998311 · 1 job", amt: "₹5,000" },
];

/* `soon` designs are previews of what is coming; the three others exist in the app today */
const TEMPLATES = [
  {
    key: "modern", name: "Modern", plan: "All plans",
    text: "A bold colour band and a clean, rounded layout. Great for everyday GST invoices.",
    points: ["Colour header band with your logo", "Rounded totals bar in your brand colour", "The default design on every account"],
  },
  {
    key: "classic", name: "Classic", plan: "Standard & Premium",
    text: "The traditional boxed GST invoice with ruled lines that accountants and banks know well.",
    points: ["Boxed layout with ruled lines", "Familiar to accountants, banks and auditors", "Clear GST summary table"],
  },
  {
    key: "minimal", name: "Minimal", plan: "Standard & Premium",
    text: "Light and airy, with thin lines and lots of space. Quietly professional.",
    points: ["Hairline rules and generous white space", "Calm, easy-to-read item list", "A large total at the foot"],
  },
  {
    key: "bold", name: "Bold", plan: "Coming soon", soon: true,
    text: "A high-contrast dark header with a big, highlighted total. Built to stand out.",
    points: ["Dark header with your company name", "Amount due shown large at the top", "Zebra-striped item rows"],
  },
  {
    key: "compact", name: "Compact", plan: "Coming soon", soon: true,
    text: "A narrow, receipt-style bill for the counter. Short, quick to read and easy to hand over.",
    points: ["Narrow receipt layout for counter sales", "Itemised bill with a UPI QR code", "Made for quick walk-in billing"],
  },
];
const N = TEMPLATES.length;
const U = 5.2;               // scroll distance of the stack, in screen heights: 1 to grow the first card, 1 for each next card, a short rest

const DOCS = ["Tax invoice", "Quotation", "Proforma invoice", "Delivery challan", "Credit note", "Sales return"];

const POINTS = [
  { icon: "fa-image", text: "Your logo and company details on every page" },
  { icon: "fa-palette", text: "Your own brand colour" },
  { icon: "fa-percent", text: "CGST, SGST and IGST split with HSN / SAC codes" },
  { icon: "fa-qrcode", text: "UPI QR code and bank details so customers can pay" },
  { icon: "fa-signature", text: "Your signature above “Authorized Signatory”" },
  { icon: "fa-file-pdf", text: "Print-ready A4 PDF, shared on WhatsApp or email" },
];

/** A small, realistic preview of one invoice design (drawn in HTML so it stays sharp at any size). */
const Paper = ({ variant }) => (
  <div className={`it-paper it-${variant}`} aria-hidden="true">
    {variant === "modern" && (
      <div className="it-band">
        <span className="it-logo">B</span>
        <div><b>Sharma Traders</b><small>GSTIN 27ABCDE1234F1Z5</small></div>
        <em>TAX INVOICE</em>
      </div>
    )}
    {variant === "classic" && (
      <div className="it-head">
        <b>Sharma Traders</b>
        <small>12 Market Road, Mumbai · GSTIN 27ABCDE1234F1Z5</small>
        <em>TAX INVOICE</em>
      </div>
    )}
    {variant === "minimal" && (
      <div className="it-head">
        <div><b>Sharma Traders</b><small>GSTIN 27ABCDE1234F1Z5</small></div>
        <em>Invoice</em>
      </div>
    )}
    {variant === "bold" && (
      <div className="it-dark">
        <div><b>Sharma Traders</b><small>GSTIN 27ABCDE1234F1Z5</small></div>
        <div className="r"><small>Amount due</small><strong>₹7,080</strong></div>
      </div>
    )}
    {variant === "compact" && (
      <div className="it-rcpt-head">
        <b>SHARMA TRADERS</b>
        <small>12 Market Road, Mumbai</small>
        <small>GSTIN 27ABCDE1234F1Z5</small>
      </div>
    )}

    {variant !== "compact" && (
      <div className="it-meta">
        <div><small>Bill to</small><b>Mehta Stores</b><span>Pune, Maharashtra</span></div>
        <div className="r"><small>Invoice no.</small><b>INV/2026/0042</b><span>Due 15 Dec 2026</span></div>
      </div>
    )}
    {variant === "compact" && <div className="it-rcpt-meta"><span>Bill INV/2026/0042</span><span>09 Dec 2026</span></div>}

    <div className="it-table">
      <div className="it-tr it-th"><span>Item</span><span className="r">Amount</span></div>
      {ITEMS.map((i) => (
        <div className="it-tr" key={i.name}><span><b>{i.name}</b><small>{i.sub}</small></span><span className="r">{i.amt}</span></div>
      ))}
    </div>

    <div className="it-totals">
      <div><span>CGST 9%</span><span>₹540</span></div>
      <div><span>SGST 9%</span><span>₹540</span></div>
      <div className="it-grand"><span>Total</span><span>₹7,080</span></div>
    </div>

    <div className="it-foot">
      <span className="it-qr" />
      <small>Pay by UPI · sharma@bank</small>
      <span className="it-sign">{variant === "compact" ? "Thank you, visit again" : "Authorized Signatory"}</span>
    </div>
  </div>
);

/**
 * The invoice card that moves like water: it leans toward the pointer on a loose spring (so it sways and settles),
 * the surface ripples while the pointer moves (an SVG displacement filter), a soft light follows the pointer,
 * and a ring spreads out from where the pointer came in.
 */
const WaterPaper = ({ variant }) => {
  const reduce = useReducedMotion();
  const fid = `itw${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const box = useRef(null);
  const disp = useRef(null);
  const settle = useRef(null);
  const leave = useRef(null);
  const [wet, setWet] = useState(false);
  const [rings, setRings] = useState([]);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const spring = { stiffness: 55, damping: 11, mass: 1 };         // loose on purpose: it overshoots and wobbles like a liquid surface
  const sx = useSpring(mx, spring);
  const sy = useSpring(my, spring);
  const rotateY = useTransform(sx, [-0.5, 0.5], [16, -16]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [-14, 14]);
  const x = useTransform(sx, [-0.5, 0.5], [-16, 16]);
  const y = useTransform(sy, [-0.5, 0.5], [-14, 14]);
  const ripple = useSpring(0, { stiffness: 55, damping: 10, mass: 1 });
  useMotionValueEvent(ripple, "change", (v) => disp.current?.setAttribute("scale", String(Math.max(0, v))));

  useEffect(() => () => { clearTimeout(settle.current); clearTimeout(leave.current); }, []);

  if (reduce) return <div className="it-wp"><Paper variant={variant} /></div>;

  const onEnter = (e) => {
    if (e.pointerType === "touch") return;
    clearTimeout(leave.current);
    setWet(true);
    const r = box.current.getBoundingClientRect();
    const id = Date.now() + Math.random();
    setRings((a) => [...a.slice(-2), { id, x: e.clientX - r.left, y: e.clientY - r.top }]);
    setTimeout(() => setRings((a) => a.filter((q) => q.id !== id)), 1450);
  };
  const onMove = (e) => {
    if (e.pointerType === "touch") return;
    const r = box.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    mx.set(px); my.set(py);
    box.current.style.setProperty("--lx", `${(px + 0.5) * 100}%`);
    box.current.style.setProperty("--ly", `${(py + 0.5) * 100}%`);
    ripple.set(Math.min(11, Math.hypot(e.movementX, e.movementY) * 0.55 + 2));   // the faster the pointer, the bigger the ripple
    clearTimeout(settle.current);
    settle.current = setTimeout(() => ripple.set(0), 160);
  };
  const onLeave = () => {
    mx.set(0); my.set(0); ripple.set(0);
    leave.current = setTimeout(() => setWet(false), 1300);              // keep the filter until the wobble has died down
  };

  return (
    <motion.div ref={box} className="it-wp" style={{ x, y, rotateX, rotateY }} onPointerEnter={onEnter} onPointerMove={onMove} onPointerLeave={onLeave}>
      <svg className="it-wfilter" aria-hidden="true" focusable="false">
        <filter id={fid} x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="4" result="noise">
            <animate attributeName="baseFrequency" dur="7s" values="0.012 0.02;0.022 0.012;0.012 0.02" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap ref={disp} in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="it-wp-surface" style={wet ? { filter: `url(#${fid})` } : undefined}>
        <Paper variant={variant} />
        <span className="it-shine" aria-hidden="true" />
      </div>
      <div className="it-rings" aria-hidden="true">
        {rings.map((r) => <span key={r.id} className="it-ring" style={{ left: r.x, top: r.y }} />)}
      </div>
    </motion.div>
  );
};

/* one full-size card of the stack; the first one starts small and grows, the others slide up over the one before */
const DeckCard = ({ t, i, p, reduce, s0, y0 }) => {
  const first = i === 0;
  const last = i === N - 1;
  const grow = 1 / U;

  // position and size, driven by scroll
  const y = useTransform(p, first ? [0, grow] : [i / U, (i + 1) / U], first ? [y0, "0vh"] : ["108vh", "0vh"], { ease: easeInOut });
  const scaleIn = useTransform(p, [0, grow], [s0, 1], { ease: easeInOut });
  const scaleOut = useTransform(p, last ? [0, 1] : [(i + 1) / U, (i + 2) / U], last ? [1, 1] : [1, 0.94]);
  const scaleBoth = useTransform(() => (first ? scaleIn.get() * scaleOut.get() : scaleOut.get()));
  const veil = useTransform(p, last ? [0, 1] : [(i + 1) / U, (i + 2) / U], last ? [0, 0] : [0, 0.32]);
  const layers = useTransform(p, [0, 0.5 * grow], [1, 0]);

  const wrapStyle = reduce ? undefined : { y, scale: scaleBoth, zIndex: i + 1 };

  return (
    <motion.div className={`it-wrap it-t-${i}`} style={wrapStyle}>
      {first && !reduce && (
        <motion.div className="it-layers" style={{ opacity: layers }} aria-hidden="true">
          <span className="it-layer it-layer-2" /><span className="it-layer it-layer-1" />
        </motion.div>
      )}
      <article className="it-card" aria-label={`${t.name} invoice design`}>
        <div className="it-inner">
          <div className="it-info">
            <div className="it-topline">
              <span className="it-count">{String(i + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}</span>
              <span className={`it-plan ${t.soon ? "is-soon" : ""}`}>{t.plan}</span>
            </div>
            <h3>{t.name}</h3>
            <p className="it-desc">{t.text}</p>
            <ul className="it-feats">
              {t.points.map((pt) => <li key={pt}><i className="fa-solid fa-circle-check" aria-hidden="true" />{pt}</li>)}
            </ul>
          </div>
          <div className="it-visual"><WaterPaper variant={t.key} /></div>
        </div>
        {!reduce && <motion.span className="it-veil" style={{ opacity: veil }} aria-hidden="true" />}
      </article>
    </motion.div>
  );
};

const InvoiceTemplates = () => {
  const { setShowLoginPopUp } = useContext(Context);
  const reduce = useReducedMotion();
  const scroller = useRef(null);
  const { scrollYProgress: raw } = useScroll({ target: scroller, offset: ["start start", "end end"] });
  // the animation follows the scroll through a soft spring, so wheel clicks and quick flicks glide instead of stepping
  const p = useSpring(raw, { stiffness: 80, damping: 26, mass: 0.7, restDelta: 0.00005 });
  const [cur, setCur] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const [short, setShort] = useState(false);            // a short phone screen has less room for the heading above the card          // phones: the first card starts larger, because the screen is tall and narrow

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 800px)");
    const on = () => { setNarrow(mq.matches); setShort(window.innerHeight < 720); };
    on();
    mq.addEventListener("change", on);
    window.addEventListener("resize", on);
    return () => { mq.removeEventListener("change", on); window.removeEventListener("resize", on); };
  }, []);

  useMotionValueEvent(raw, "change", (v) => {
    const t = v * U;
    setCur(Math.min(N - 1, Math.max(0, Math.round(t))));
  });

  const headOpacity = useTransform(p, [0, 0.55 / U], [1, 0]);
  const headY = useTransform(p, [0, 0.55 / U], [0, -48]);

  return (
    <section id="templates" className="it-section">
      <div ref={scroller} className={`it-scroll ${reduce ? "is-static" : ""}`} style={reduce ? undefined : { "--it-units": U + 1 }}>
        <div className="it-stage">
          <motion.div className="it-head-block" style={reduce ? undefined : { opacity: headOpacity, y: headY }}>
            <span className="lp-eyebrow">Invoice templates</span>
            <h2>Invoices that look as professional as your business</h2>
            <p>Choose a design, add your logo and brand colour, and every invoice, quotation and credit note you send uses it.</p>
          </motion.div>

          <div className="it-deck">
            {TEMPLATES.map((t, i) => <DeckCard key={t.key} t={t} i={i} p={p} reduce={reduce} s0={narrow ? (short ? 0.6 : 0.72) : 0.58} y0={narrow ? (short ? "7vh" : "4vh") : "10vh"} />)}
          </div>

          {!reduce && (
            <div className="it-dots" aria-hidden="true">
              {TEMPLATES.map((t, i) => <span key={t.key} className={i === cur ? "on" : ""} />)}
            </div>
          )}
        </div>
      </div>

      <div className="lp-container it-below">
        <Reveal y={20} className="it-more">
          <div className="it-docs">
            <h4>One design for every document</h4>
            <ul>{DOCS.map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
          <ul className="it-points">
            {POINTS.map((pt) => <li key={pt.text}><i className={`fa-solid ${pt.icon}`} />{pt.text}</li>)}
          </ul>
        </Reveal>

        <div className="it-cta">
          <button type="button" className="lp-btn lp-btn-primary lp-btn-lg" onClick={() => setShowLoginPopUp(true)}>
            Create your first invoice free
          </button>
          <p>Every account starts with the Modern design. Classic and Minimal come with Standard and Premium. Bold and Compact are coming soon.</p>
        </div>
      </div>
    </section>
  );
};

export default InvoiceTemplates;

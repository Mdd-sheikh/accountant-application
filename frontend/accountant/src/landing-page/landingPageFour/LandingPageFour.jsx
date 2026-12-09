import React, { useContext, useRef, useState } from "react";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { Context } from "../../context/Context";
import "./Industries.css";

/**
 * "Made for every type of business": a 3D wheel of the nine businesses that turns as the page scrolls.
 * The business at the front is described in the panel beside it, with a small three-step flow of cards joined by dashed arrows.
 * Every detail below describes something the app does today (HSN and GST rate on items, stock with low-stock alerts,
 * counter billing, challans, recurring invoices, quotations, follow-ups, UPI QR, WhatsApp sharing).
 */
const BUSINESSES = [
  {
    title: "E-Commerce", icon: "fa-bag-shopping",
    tagline: "Bill orders as fast as they arrive.",
    points: [
      "Paste a WhatsApp or chat order and get a drafted invoice to check",
      "Save every product once with its HSN code and GST rate",
      "Share the invoice link on WhatsApp or email in one tap",
      "Credit notes and sales returns for orders that come back",
    ],
    flow: [["Order in", "fa-comment-dots"], ["Invoice", "fa-file-invoice"], ["Shared", "fa-share-nodes"]],
  },
  {
    title: "Hardware", icon: "fa-screwdriver-wrench",
    tagline: "Many items, many units, all billed correctly.",
    points: [
      "Units like PCS, KG and BAG saved on every item",
      "Stock count drops as you bill, with low-stock alerts",
      "Delivery challans with the vehicle number for goods you send out",
      "E-way bill portal file for bigger consignments",
    ],
    flow: [["Items", "fa-boxes-stacked"], ["Challan", "fa-truck"], ["Invoice", "fa-file-invoice"]],
  },
  {
    title: "Electronics", icon: "fa-laptop",
    tagline: "Higher-value bills, with the tax done right.",
    points: [
      "HSN code and GST rate saved on every product",
      "CGST and SGST, or IGST, worked out from the place of supply",
      "Print-ready PDF with your logo, bank details and UPI QR",
      "E-invoice portal file for businesses that need it",
    ],
    flow: [["Pick item", "fa-laptop"], ["GST split", "fa-percent"], ["PDF bill", "fa-file-pdf"]],
  },
  {
    title: "Jewellery", icon: "fa-gem",
    tagline: "Clear tax lines on every high-value bill.",
    points: [
      "Set the HSN code and GST rate once for each item",
      "Discounts on the bill, with the tax shown clearly",
      "Part payments recorded against each invoice",
      "A customer ledger of what is paid and what is due",
    ],
    flow: [["Item", "fa-gem"], ["Bill", "fa-file-invoice"], ["Part paid", "fa-wallet"]],
  },
  {
    title: "Supermarkets", icon: "fa-store",
    tagline: "Quick billing at the counter.",
    points: [
      "A counter billing screen made for walk-in customers",
      "Stock updates as items sell, with low-stock alerts",
      "UPI QR on every bill so customers can pay on the spot",
      "Sales and GST reports whenever you need them",
    ],
    flow: [["Pick items", "fa-cart-plus"], ["Counter bill", "fa-cash-register"], ["UPI QR", "fa-qrcode"]],
  },
  {
    title: "Grocery", icon: "fa-cart-shopping",
    tagline: "Everyday sales, simple and fast.",
    points: [
      "Items sold by PCS, KG or BAG, with prices saved",
      "Counter bills for walk-ins, full invoices for regular buyers",
      "Regular customers' dues tracked in their own ledger",
      "Sales and GST reports when it is time to file",
    ],
    flow: [["Items", "fa-basket-shopping"], ["Counter bill", "fa-cash-register"], ["Ledger", "fa-book"]],
  },
  {
    title: "Medical", icon: "fa-briefcase-medical",
    tagline: "Accurate bills for clinics, pharmacies and labs.",
    points: [
      "Items saved with the HSN code and the right GST rate",
      "Stock with low-stock alerts for fast-moving items",
      "Customer records with phone number or GSTIN",
      "Quotations, delivery challans and credit notes included",
    ],
    flow: [["Customer", "fa-user"], ["Bill", "fa-file-invoice"], ["Shared", "fa-share-nodes"]],
  },
  {
    title: "Lifestyle", icon: "fa-spa",
    tagline: "Salons, gyms and studios: bill services with ease.",
    points: [
      "SAC codes for services, alongside HSN codes for products",
      "Recurring invoices for memberships and monthly clients",
      "One-tap payment follow-ups for late payers",
      "Invoices sent on WhatsApp right after each visit",
    ],
    flow: [["Service", "fa-spa"], ["Recurring", "fa-rotate"], ["Follow-up", "fa-bell"]],
  },
  {
    title: "Fashion", icon: "fa-shirt",
    tagline: "From a boutique counter to wholesale orders.",
    points: [
      "Discounts on the bill, with the GST worked out for you",
      "Items grouped by category so they are quick to find",
      "Quotations for bulk and wholesale buyers",
      "Delivery challan and invoice for every dispatch",
    ],
    flow: [["Quote", "fa-file-lines"], ["Invoice", "fa-file-invoice"], ["Dispatch", "fa-truck-fast"]],
  },
];
const N = BUSINESSES.length;
const STEP = 360 / N;                 // degrees between two businesses on the wheel
const UNITS = 7.4;                    // height of the scroll area, in screen heights

/* angular distance (0 to 180) between a tile and the front of the wheel */
const distFromFront = (i, rotation) => Math.abs(((((i * STEP + rotation) % 360) + 540) % 360) - 180);

const Tile = ({ b, i, rot, active, onPick, reduce }) => {
  // tiles away from the front fade and shrink a little as the wheel turns
  const opacity = useTransform(rot, (r) => { const d = distFromFront(i, r); return d > 100 ? 0 : 1 - (d / 100) * 0.7; });
  const scale = useTransform(rot, (r) => 1 - (Math.min(distFromFront(i, r), 100) / 100) * 0.2);

  return (
    <div className="ind-slot" style={{ "--i": i }}>
      <motion.button
        type="button"
        className={`ind-tile ${active ? "on" : ""}`}
        style={reduce ? undefined : { opacity, scale }}
        onClick={() => onPick(i)}
        aria-pressed={active}
        aria-label={`${b.title}: show details`}
      >
        <span className="ind-tile-ico"><i className={`fa-solid ${b.icon}`} aria-hidden="true" /></span>
        <span className="ind-tile-name">{b.title}</span>
        <span className="ind-tile-no">{String(i + 1).padStart(2, "0")}</span>
      </motion.button>
    </div>
  );
};

const Arrow = ({ down }) => (
  <span className={`ind-arrow ${down ? "is-down" : "is-up"}`} aria-hidden="true">
    <svg width="70" height="50" viewBox="0 0 70 50">
      <path className="ind-arrow-path" d={down ? "M4 14 C 26 14, 34 34, 60 34" : "M4 34 C 26 34, 34 14, 60 14"} markerEnd="url(#ind-ah)" />
    </svg>
    <i className="ind-dot" />
  </span>
);

const Panel = ({ b, i, on, onStart }) => (
  <article className={`ind-panel ${on ? "on" : ""}`} aria-hidden={!on} aria-label={`${b.title} billing details`}>
    <header className="ind-panel-head">
      <span className="ind-ico"><i className={`fa-solid ${b.icon}`} aria-hidden="true" /></span>
      <div>
        <span className="ind-count">{String(i + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}</span>
        <h3>{b.title}</h3>
      </div>
    </header>
    <p className="ind-tag">{b.tagline}</p>
    <ul className="ind-points">
      {b.points.map((p, k) => (
        <li key={p} style={{ "--k": k }}><i className="fa-solid fa-circle-check" aria-hidden="true" />{p}</li>
      ))}
    </ul>
    <div className="ind-flow" aria-label={`How billing works for ${b.title}`}>
      {b.flow.map(([label, icon], k) => (
        <React.Fragment key={label}>
          <div className="ind-node" style={{ "--k": k }}>
            <span className="ind-nico"><i className={`fa-solid ${icon}`} aria-hidden="true" /></span>
            <span className="ind-bars"><i /><i /></span>
            <b>{label}</b>
          </div>
          {k < b.flow.length - 1 && <Arrow down={k % 2 === 1} />}
        </React.Fragment>
      ))}
    </div>
    <button type="button" className="ind-cta" onClick={onStart} tabIndex={on ? 0 : -1}>
      Start free <i className="fa-solid fa-arrow-right" aria-hidden="true" />
    </button>
  </article>
);

const LandingPageFour = () => {
  const { setShowLoginPopUp } = useContext(Context);
  const reduce = useReducedMotion();
  const scroller = useRef(null);
  const [idx, setIdx] = useState(0);

  const { scrollYProgress: raw } = useScroll({ target: scroller, offset: ["start start", "end end"] });
  const prog = useTransform(raw, [0.05, 0.95], [0, 1], { clamp: true });                       // a short rest at the start and at the end
  const smooth = useSpring(prog, { stiffness: 70, damping: 22, mass: 0.8, restDelta: 0.0001 });  // the wheel glides to each business
  const still = useMotionValue(0);
  const rot = useTransform(reduce ? still : smooth, (v) => -v * (N - 1) * STEP);

  useMotionValueEvent(smooth, "change", (v) => { if (!reduce) setIdx(Math.min(N - 1, Math.max(0, Math.round(v * (N - 1))))); });

  // choosing a business scrolls the page to the spot where the wheel shows it
  const pick = (i) => {
    if (reduce || !scroller.current) { setIdx(i); return; }
    const r = scroller.current.getBoundingClientRect();
    const trav = r.height - window.innerHeight;
    const p = 0.05 + 0.9 * (i / (N - 1));
    window.scrollTo({ top: r.top + window.scrollY + trav * p, behavior: "smooth" });
  };

  return (
    <section id="industries" className="ind-section" aria-labelledby="ind-title">
      <svg className="ind-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <marker id="ind-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M1 1 L9 5 L1 9" fill="none" stroke="#485EB0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </marker>
        </defs>
      </svg>

      <div ref={scroller} className={`ind-scroll ${reduce ? "is-static" : ""}`} style={reduce ? undefined : { "--ind-units": UNITS }}>
        <div className="ind-stage">
          <div className="lp-container ind-top">
            <span className="lp-eyebrow">Industries</span>
            <h2 id="ind-title">Made for every type of business</h2>
            <p>Accurate, compliant and hassle-free GST billing, whatever you sell. {reduce ? "Choose a business to see how it works." : "Scroll to turn the wheel."}</p>
          </div>

          <div className="lp-container ind-grid">
            {/* the wheel */}
            <div className="ind-wheel">
              <div className="ind-persp">
                <div className="ind-back">
                  <motion.div className="ind-ring" style={reduce ? undefined : { rotateY: rot }}>
                    {BUSINESSES.map((b, i) => <Tile key={b.title} b={b} i={i} rot={rot} active={idx === i} onPick={pick} reduce={reduce} />)}
                  </motion.div>
                </div>
              </div>
              <svg className="ind-floor" viewBox="0 0 420 90" aria-hidden="true">
                <ellipse className="ind-orbit" cx="210" cy="45" rx="200" ry="30" />
                {!reduce && (
                  <circle r="5" className="ind-orbit-dot">
                    <animateMotion dur="9s" repeatCount="indefinite" path="M10 45 a200 30 0 1 0 400 0 a200 30 0 1 0 -400 0" />
                  </circle>
                )}
              </svg>
              {!reduce && <p className="ind-hint" aria-hidden="true"><i className="fa-solid fa-computer-mouse" /> Scroll to explore</p>}
            </div>

            {/* the details */}
            <div className="ind-details">
              <div className="ind-panels" aria-live="polite">
                {BUSINESSES.map((b, i) => <Panel key={b.title} b={b} i={i} on={idx === i} onStart={() => setShowLoginPopUp(true)} />)}
              </div>
              <div className="ind-dots" aria-hidden="true">
                {BUSINESSES.map((b, i) => <span key={b.title} className={i === idx ? "on" : i < idx ? "past" : ""} />)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="lp-container ind-after">
        <a href="#features" className="lp-btn lp-btn-outline lp-btn-lg">Explore all features</a>
      </div>
    </section>
  );
};

export default LandingPageFour;

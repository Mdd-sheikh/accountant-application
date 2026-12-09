import React, { useRef, useState } from "react";
import { motion, easeInOut, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import Reveal from "../shared/Reveal";
import "./Comparison.css";

// "Typical" means the common baseline of basic billing apps, not any named product.
// Every row of the old table is kept: the four a typical app has, then the fifteen it usually does not.
const rows = [
  { feature: "GST invoices with CGST / SGST / IGST", us: true, typical: true, icon: "fa-file-invoice-dollar" },
  { feature: "PDF, WhatsApp and email sharing", us: true, typical: true, icon: "fa-share-nodes" },
  { feature: "Team members with roles and an activity log", us: true, typical: true, note: "Standard", icon: "fa-users" },
  { feature: "Your own invoice design and brand colour", us: true, typical: true, note: "Standard", icon: "fa-palette" },

  { feature: "Create an invoice from a pasted message", us: true, typical: false, icon: "fa-comment-dots" },
  { feature: "Create an invoice from a photo of a bill", us: true, typical: false, icon: "fa-camera" },
  { feature: "Create an invoice by speaking (English / Hindi)", us: true, typical: false, note: "Premium", icon: "fa-microphone" },
  { feature: "Photo of a bill becomes an expense", us: true, typical: false, note: "Premium", icon: "fa-receipt" },
  { feature: "Search in plain English (“unpaid this month”)", us: true, typical: false, icon: "fa-magnifying-glass" },
  { feature: "Ask your books a question, by typing or by voice", us: true, typical: false, note: "Premium", icon: "fa-comments" },
  { feature: "Guided setup and demo data so you can try it in a minute", us: true, typical: false, icon: "fa-wand-magic-sparkles" },

  { feature: "Catches GST mistakes and duplicates before you send", us: true, typical: false, note: "Standard", icon: "fa-shield-halved" },
  { feature: "GSTR-1 and GSTR-3B figures with due dates and a pre-filing check", us: true, typical: false, note: "Standard", icon: "fa-file-shield" },
  { feature: "Bank statement import that matches payments to invoices", us: true, typical: false, note: "Premium", icon: "fa-building-columns" },
  { feature: "A read-only link for your accountant", us: true, typical: false, note: "Premium", icon: "fa-link" },

  { feature: "Late-payer score for each customer", us: true, typical: false, note: "Standard", icon: "fa-gauge-high" },
  { feature: "Cash-flow forecast", us: true, typical: false, note: "Standard", icon: "fa-chart-line" },
  { feature: "Automatic payment reminders before and after the due date", us: true, typical: false, note: "Premium", icon: "fa-bell" },
  { feature: "A daily summary of dues and collections on WhatsApp or email", us: true, typical: false, note: "Premium", icon: "fa-envelope-open-text" },
];

const STAGES = [
  { key: "form", short: "Form", label: "The billing form", from: 0, to: 4, tag: "01 · The billing form", title: "Most apps stop here.",
    text: "Most invoicing apps stop at creating an invoice. These four are what you get from a typical billing form." },
  { key: "faster", short: "Faster", label: "Create it faster", from: 4, to: 11, tag: "02 · Create it faster", title: "Skip the typing.",
    text: "Paste a message, snap a bill or just speak. Your invoice is drafted for you to check." },
  { key: "right", short: "Right", label: "Get it right", from: 11, to: 15, tag: "03 · Get it right", title: "Catch mistakes before they cost you.",
    text: "Wrong GST, duplicates and missing details are flagged before you send. Filing figures are ready for your CA." },
  { key: "paid", short: "Paid", label: "Get paid", from: 15, to: 19, tag: "04 · Get paid", title: "Know who pays, and chase the rest.",
    text: "Late-payer scores, a cash-flow forecast and automatic reminders help you collect on time." },
];
const N = STAGES.length;
const UNITS = 4.8;                                   // height of the scroll area, in screen heights
const P = [0, 0.1, 0.3, 0.4, 0.6, 0.7, 0.9, 1];       // hold, slide, hold, slide, hold, slide, hold

const Card = ({ r, k }) => (
  <li className="cmp-card" style={{ "--k": k }}>
    <span className="cmp-cico"><i className={`fa-solid ${r.icon}`} aria-hidden="true" /></span>
    <div className="cmp-cbody">
      <b>{r.feature}{r.note && <em>{r.note}</em>}</b>
      <span className="cmp-marks">
        <span className="us"><i className="fa-solid fa-check" aria-hidden="true" /> Bookwisely</span>
        <span className={r.typical ? "yes" : "no"}><i className={`fa-solid ${r.typical ? "fa-check" : "fa-minus"}`} aria-hidden="true" /> Typical apps</span>
      </span>
    </div>
  </li>
);

const Comparison = () => {
  const reduce = useReducedMotion();
  const scroller = useRef(null);
  const [idx, setIdx] = useState(0);

  const { scrollYProgress: raw } = useScroll({ target: scroller, offset: ["start start", "end end"] });
  const smooth = useSpring(raw, { stiffness: 70, damping: 22, mass: 0.8, restDelta: 0.0001 });   // the strip glides instead of stepping
  const x = useTransform(smooth, P, ["0%", "0%", "-25%", "-25%", "-50%", "-50%", "-75%", "-75%"], { ease: easeInOut });   // the panels slide right to left
  const tokenLeft = useTransform(smooth, P, ["0%", "0%", "33.333%", "33.333%", "66.667%", "66.667%", "100%", "100%"], { ease: easeInOut });   // the invoice slides left to right
  const lineW = tokenLeft;

  useMotionValueEvent(smooth, "change", (v) => { if (!reduce) setIdx(v < 0.2 ? 0 : v < 0.5 ? 1 : v < 0.8 ? 2 : 3); });

  const goTo = (i) => {
    if (reduce || !scroller.current) return;
    const r = scroller.current.getBoundingClientRect();
    const trav = r.height - window.innerHeight;
    window.scrollTo({ top: r.top + window.scrollY + trav * [0.05, 0.35, 0.65, 0.95][i], behavior: "smooth" });
  };

  return (
    <section id="compare" className="cmp-section" aria-labelledby="cmp-title">
      <div ref={scroller} className={`cmp-scroll ${reduce ? "is-static" : ""}`} style={reduce ? undefined : { "--cmp-u": UNITS }}>
        <div className="cmp-stage">
          <div className="lp-container cmp-head">
            <Reveal className="cmp-headin">
              <span className="lp-eyebrow">Compare</span>
              <h2 id="cmp-title">More than a billing form</h2>
              <p>Most invoicing apps stop at creating an invoice. Bookwisely helps you create it faster, get it right, and get paid.</p>
            </Reveal>

            {/* the track: an invoice travels left to right while the panels slide right to left */}
            {!reduce && (
              <div className="cmp-rail" aria-hidden="true">
                <div className="cmp-rail-in">
                  <span className="cmp-line" />
                  <motion.span className="cmp-line fill" style={{ width: lineW }} />
                  {STAGES.map((s, i) => (
                    <button key={s.key} type="button" tabIndex={-1} className={`cmp-st ${i <= idx ? "on" : ""} ${i === idx ? "now" : ""}`} style={{ left: `${(i * 100) / (N - 1)}%` }} onClick={() => goTo(i)}>
                      <i /><b><span className="long">{s.label}</span><span className="short">{s.short}</span></b>
                    </button>
                  ))}
                  <motion.span className={`cmp-token ${idx === N - 1 ? "paid" : ""}`} style={{ left: tokenLeft }}>
                    <i className="fa-solid fa-file-invoice" />
                    <em><i className="fa-solid fa-check" /></em>
                  </motion.span>
                </div>
              </div>
            )}
          </div>

          <div className="cmp-view">
            <motion.div className="cmp-track" style={reduce ? undefined : { x }}>
              {STAGES.map((s, si) => {
                const list = rows.slice(s.from, s.to);
                return (
                  <section key={s.key} className={`cmp-panel ${idx === si || reduce ? "on" : ""} ${si === 0 ? "is-form" : ""}`} aria-label={s.label}>
                    <div className="lp-container cmp-in">
                      <div className="cmp-side">
                        <span className="cmp-tag">{s.tag}</span>
                        <h3>{s.title}</h3>
                        <p>{s.text}</p>
                        {si === 0 ? (
                          <div className="cmp-form" aria-hidden="true">
                            <div className="f"><span>Customer</span><i /></div>
                            <div className="f"><span>Item</span><i /></div>
                            <div className="f"><span>Amount</span><i /></div>
                            <div className="b">Create invoice</div>
                            <div className="stop">…and that is where it stops.</div>
                          </div>
                        ) : (
                          <span className="cmp-count">{list.length} things a billing form can't do</span>
                        )}
                      </div>
                      <ul className="cmp-cards">
                        {list.map((r, k) => <Card key={r.feature} r={r} k={k} />)}
                      </ul>
                    </div>
                  </section>
                );
              })}
            </motion.div>
          </div>
        </div>
      </div>

      {/* the same comparison as a plain table, for screen readers and search engines */}
      <table className="cmp-sr">
        <caption>Bookwisely compared with typical billing apps</caption>
        <thead><tr><th scope="col">Feature</th><th scope="col">Bookwisely</th><th scope="col">Typical billing apps</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.feature}>
              <th scope="row">{r.feature}{r.note ? ` (${r.note})` : ""}</th>
              <td>{r.us ? "Included" : "Not included"}</td>
              <td>{r.typical ? "Included" : "Usually not included"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="lp-cmp-foot cmp-foot">“Typical billing apps” describes the common baseline of basic invoicing tools. Features vary by product and plan.</p>
    </section>
  );
};

export default Comparison;

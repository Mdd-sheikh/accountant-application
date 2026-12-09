import React, { useRef } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import "./HowItWorks.css";

/* ───────── the four little illustrated cards (SVG, brand blue) ───────── */
const CARD = { fill: "#fff", stroke: "#DDE2F2" };

const ArtCreate = () => (
  <svg viewBox="0 0 220 180" role="img" aria-label="Setting up a company profile">
    <rect x="8" y="8" width="204" height="164" rx="16" {...CARD} />
    <rect x="24" y="24" width="172" height="48" rx="11" fill="#485EB0" />
    <circle cx="48" cy="48" r="13" fill="#fff" />
    <path d="M42 48 l4 4 8 -9" fill="none" stroke="#485EB0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="70" y="40" width="70" height="7" rx="3.5" fill="#fff" opacity=".95" />
    <rect x="70" y="53" width="46" height="6" rx="3" fill="#fff" opacity=".55" />
    <rect className="hw-grow" x="24" y="86" width="172" height="13" rx="6.5" fill="#E9ECF7" style={{ "--d": "0s" }} />
    <rect className="hw-grow" x="24" y="106" width="120" height="13" rx="6.5" fill="#E9ECF7" style={{ "--d": ".35s" }} />
    <rect x="152" y="104" width="44" height="17" rx="8.5" fill="#E1F0E8" />
    <path className="hw-tick" pathLength="1" d="M165 113 l4 4 8 -9" fill="none" stroke="#2E9E6B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="24" y="134" width="172" height="26" rx="8" fill="#485EB0" />
    <rect x="76" y="144" width="68" height="6" rx="3" fill="#fff" opacity=".9" />
  </svg>
);

const ArtAdd = () => (
  <svg viewBox="0 0 220 180" role="img" aria-label="Adding customers and items">
    <rect x="8" y="8" width="204" height="164" rx="16" {...CARD} />
    <rect x="24" y="22" width="70" height="8" rx="4" fill="#121212" opacity=".75" />
    <rect x="150" y="17" width="46" height="18" rx="9" fill="#485EB0" />
    <path d="M168 26 h10 M173 21 v10" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    {[0, 1, 2].map((i) => (
      <g key={i} className={`hw-row hw-row-${i}`}>
        <rect x="22" y={46 + i * 34} width="176" height="28" rx="9" fill="#F3F5FB" />
        <circle cx="40" cy={60 + i * 34} r="9" fill={["#485EB0", "#8E9DD6", "#B9C2E3"][i]} />
        <rect x="56" y={53 + i * 34} width={[74, 58, 84][i]} height="6" rx="3" fill="#121212" opacity=".5" />
        <rect x="56" y={63 + i * 34} width="40" height="5" rx="2.5" fill="#121212" opacity=".2" />
        <rect x="160" y={55 + i * 34} width="28" height="10" rx="5" fill="#E4E8F5" />
      </g>
    ))}
    <g className="hw-pointer">
      <path d="M0 0 L0 17 L4.8 12.6 L8.2 20 L11 18.8 L7.6 11.6 L14 11.6 Z" fill="#121212" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
    </g>
  </svg>
);

const ArtInvoice = () => (
  <svg viewBox="0 0 220 180" role="img" aria-label="A GST invoice being generated">
    <rect x="8" y="8" width="204" height="164" rx="16" {...CARD} />
    <rect x="24" y="22" width="64" height="9" rx="4.5" fill="#485EB0" />
    <rect x="24" y="36" width="42" height="5" rx="2.5" fill="#121212" opacity=".2" />
    <g className="hw-gst"><rect x="150" y="20" width="46" height="20" rx="6" fill="#E4E8F5" /><text x="173" y="34" textAnchor="middle" fontSize="11" fontWeight="800" fill="#485EB0">GST</text></g>
    <line x1="24" y1="52" x2="196" y2="52" stroke="#E9ECF7" />
    {[0, 1, 2].map((i) => (
      <g key={i} className={`hw-line hw-line-${i}`}>
        <rect x="24" y={62 + i * 20} width={[84, 70, 92][i]} height="6" rx="3" fill="#121212" opacity=".4" />
        <rect x="160" y={62 + i * 20} width="36" height="6" rx="3" fill="#121212" opacity=".22" />
      </g>
    ))}
    <line x1="24" y1="124" x2="196" y2="124" stroke="#E9ECF7" />
    <rect x="24" y="136" width="66" height="22" rx="8" fill="#485EB0" className="hw-btn" />
    <rect x="38" y="144" width="38" height="6" rx="3" fill="#fff" opacity=".9" />
    <g className="hw-coin">
      <circle cx="166" cy="146" r="17" fill="#F4C84A" stroke="#E2AE2A" strokeWidth="2" />
      <text x="166" y="152" textAnchor="middle" fontSize="17" fontWeight="800" fill="#B07F0B">₹</text>
    </g>
  </svg>
);

const ArtShare = () => (
  <svg viewBox="0 0 220 180" role="img" aria-label="Sharing the invoice and tracking payments">
    <rect x="8" y="8" width="204" height="164" rx="16" {...CARD} />
    <g className="hw-bubble">
      <rect x="130" y="18" width="68" height="26" rx="13" fill="#25D366" />
      <path d="M142 44 l-4 9 10 -5 z" fill="#25D366" />
      <rect x="144" y="27" width="40" height="6" rx="3" fill="#fff" opacity=".92" />
    </g>
    <rect x="24" y="22" width="60" height="8" rx="4" fill="#121212" opacity=".72" />
    {[0, 1, 2, 3].map((i) => (
      <g key={i}>
        <circle cx="34" cy={68 + i * 25} r="8" fill={i === 2 ? "#F4C84A" : "#485EB0"} opacity={i === 2 ? 1 : 0.9} />
        {i !== 2 && <path className={`hw-check hw-check-${i}`} pathLength="1" d={`M30 ${68 + i * 25} l3 3 6 -7`} fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />}
        <rect x="52" y={64 + i * 25} width={[100, 84, 92, 76][i]} height="7" rx="3.5" fill="#E4E8F5" />
        <rect x="164" y={63 + i * 25} width="32" height="9" rx="4.5" fill={i === 2 ? "#FBEFC5" : "#E1F0E8"} />
      </g>
    ))}
  </svg>
);

const steps = [
  { Art: ArtCreate, title: "Create your account", text: "Sign up in under a minute and add your company details, GSTIN and logo." },
  { Art: ArtAdd, title: "Add customers & items", text: "Save customers and products once. GST details can be fetched from the GSTIN." },
  { Art: ArtInvoice, title: "Generate the invoice", text: "Create a GST-ready invoice and download a professional PDF in one click." },
  { Art: ArtShare, title: "Share & track", text: "Send it on WhatsApp, then see who has paid and who is still pending." },
];

/* dashed arrows between the cards (desktop): each one leaves a card and curves into the next */
const arrowPaths = [
  "M234 108 C 266 108 250 258 274 258",
  "M489 258 C 521 258 505 108 529 108",
  "M744 108 C 776 108 760 258 784 258",
];

const HowItWorks = () => {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const on = inView || reduce;

  return (
    <section id="how-it-works" className="lp-section lp-section-alt hw-section">
      <div className="lp-container">
        <div className={`hw-panel ${on ? "is-in" : ""}`} ref={ref}>
          <div className="hw-head">
            <span className="hw-bar" aria-hidden="true" />
            <p className="hw-eyebrow">How it works</p>
            <h2>From sign-up to paid invoice in four steps</h2>
            <p className="hw-sub">No training, no spreadsheets. Just a clean workflow that gets out of your way.</p>
          </div>

          <ol className="hw-stage">
            {/* dashed connectors, drawn behind the cards on wide screens */}
            <svg className="hw-links" viewBox="0 0 1000 430" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <marker id="hw-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M1 1 L9 5 L1 9" fill="none" stroke="#485EB0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </marker>
              </defs>
              {arrowPaths.map((d, i) => (
                <g key={i}>
                  <path id={`hw-p${i}`} className="hw-link" d={d} markerEnd="url(#hw-arrow)" style={{ "--d": `${0.7 + i * 0.55}s` }} />
                  {!reduce && (
                    <circle r="4.5" className="hw-dot" style={{ "--d": `${1.4 + i * 0.55}s` }}>
                      <animateMotion dur="2.8s" begin={`${1.4 + i * 0.55}s`} repeatCount="indefinite" rotate="auto">
                        <mpath href={`#hw-p${i}`} />
                      </animateMotion>
                    </circle>
                  )}
                </g>
              ))}
            </svg>

            {steps.map(({ Art, title, text }, i) => (
              <li key={title} className={`hw-node hw-node-${i + 1}`} style={{ "--i": i }}>
                <div className="hw-art"><Art /></div>
                <span className="hw-num" aria-hidden="true">{i + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;

import React, { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import Reveal from "../shared/Reveal";
import "./Features.css";

/* ───────── a small animated picture for each feature (HTML + CSS, brand blue) ───────── */
const VzInvoice = () => (
  <div className="vz vz-inv">
    <div className="vz-card">
      <div className="vz-row vz-hd"><b>TAX INVOICE</b><i>INV/2026/0042</i></div>
      {[["Blue Widget", "₹1,000"], ["Consulting", "₹5,000"]].map(([n, a], k) => (
        <div className="vz-row vz-li" style={{ "--k": k }} key={n}><span>{n}</span><b>{a}</b></div>
      ))}
      <div className="vz-chips"><span>CGST 9%</span><span>SGST 9%</span></div>
      <div className="vz-row vz-total"><span>Total</span><b>₹7,080</b></div>
    </div>
  </div>
);

const VzLedger = () => (
  <div className="vz vz-led">
    <div className="vz-card">
      {[["Sale · INV/0042", "+ ₹7,080", "in"], ["Rent · December", "− ₹12,000", "out"], ["Receipt · Mehta Stores", "+ ₹5,000", "in"]].map(([n, a, t], k) => (
        <div className="vz-row vz-li" style={{ "--k": k }} key={n}><span>{n}</span><b className={t}>{a}</b></div>
      ))}
      <div className="vz-bal"><span>Closing balance</span><i><u /></i></div>
    </div>
  </div>
);

const VzTeam = () => (
  <div className="vz vz-team">
    <div className="vz-people">
      {[["A", "Admin"], ["R", "Staff"], ["C", "CA · read-only"]].map(([l, r], k) => (
        <div className="vz-person" style={{ "--k": k }} key={l}><span className="vz-av">{l}</span><em>{r}</em></div>
      ))}
    </div>
    <div className="vz-log"><i className="fa-solid fa-clock-rotate-left" /> Riya edited INV/2026/0042 · just now</div>
  </div>
);

const VzChart = () => (
  <div className="vz vz-chart">
    <div className="vz-bars">
      {[38, 62, 46, 84, 58, 92].map((h, k) => <i key={k} style={{ "--h": `${h}%`, "--k": k }} />)}
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M4 30 C 20 28, 24 16, 38 20 S 62 30, 72 12 S 90 6, 98 4" /></svg>
    </div>
    <div className="vz-cap"><span>Sales</span><span>Profit &amp; loss</span></div>
  </div>
);

const VzPay = () => (
  <div className="vz vz-pay">
    <div className="vz-card">
      <div className="vz-row vz-li" style={{ "--k": 0 }}><span>Mehta Stores</span><em className="pill ok">Paid</em></div>
      <div className="vz-row vz-li" style={{ "--k": 1 }}><span>Shah Traders</span><em className="pill part">Part paid</em></div>
      <div className="vz-row vz-li" style={{ "--k": 2 }}><span>Joshi &amp; Co</span><em className="pill late">Overdue</em></div>
      <div className="vz-wa"><i className="fa-brands fa-whatsapp" /> Send reminder</div>
    </div>
  </div>
);

const VzGst = () => (
  <div className="vz vz-gst">
    <div className="vz-card">
      {["GSTR-1 · figures ready", "GSTR-3B · figures ready", "Pre-filing check passed"].map((t, k) => (
        <div className="vz-row vz-li" style={{ "--k": k }} key={t}>
          <span className="vz-tick"><svg viewBox="0 0 16 16"><path pathLength="1" d="M3 8.5 l3.2 3.2 L13 4.6" /></svg></span><span>{t}</span>
        </div>
      ))}
      <div className="vz-csv"><i className="fa-solid fa-file-csv" /> Download CSV for your CA</div>
    </div>
  </div>
);

const VzChat = () => (
  <div className="vz vz-chat">
    <div className="vz-bub me">Who owes me the most?</div>
    <div className="vz-bub dots"><i /><i /><i /></div>
    <div className="vz-bub bot"><b>Mehta Stores</b><span>₹46,200 outstanding · 3 invoices</span></div>
  </div>
);

const VzCloud = () => (
  <div className="vz vz-cloud">
    <span className="vz-dev d1"><i className="fa-solid fa-laptop" /></span>
    <span className="vz-link l1"><u /></span>
    <span className="vz-cl"><i className="fa-solid fa-cloud" /><em>Backed up just now</em></span>
    <span className="vz-link l2"><u /></span>
    <span className="vz-dev d2"><i className="fa-solid fa-mobile-screen" /></span>
  </div>
);

const VzFill = () => (
  <div className="vz vz-fill">
    <div className="vz-msg"><i className="fa-brands fa-whatsapp" /> 2 widgets for Mehta, ₹1,000 each</div>
    <div className="vz-wave" aria-hidden="true">{[0, 1, 2, 3, 4, 5, 6].map((k) => <i key={k} style={{ "--k": k }} />)}</div>
    <div className="vz-arrow"><i className="fa-solid fa-arrow-down" /></div>
    <div className="vz-mini"><b>INV/0043</b><span>Mehta Stores</span><em>₹2,360</em></div>
  </div>
);

const VzInsight = () => (
  <div className="vz vz-ins">
    {[["Mehta Stores", "Pays on time", 90, "ok"], ["Joshi & Co", "Often late", 34, "late"]].map(([n, t, v, c], k) => (
      <div className="vz-cust" style={{ "--k": k }} key={n}>
        <div><b>{n}</b><span>{t}</span></div>
        <i className={`m ${c}`}><u style={{ width: `${v}%` }} /></i>
      </div>
    ))}
    <svg className="vz-fc" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M2 18 C 20 18, 30 8, 50 12 S 80 20, 98 5" /></svg>
    <span className="vz-fcl">Cash-flow forecast</span>
  </div>
);

const VzGuard = () => (
  <div className="vz vz-guard">
    <div className="vz-card">
      <div className="vz-row vz-li" style={{ "--k": 0 }}><span>Bill to · Mehta Stores</span><em className="pill ok">OK</em></div>
      <div className="vz-row vz-li flag" style={{ "--k": 1 }}><span>GSTIN</span><em className="pill late">Missing</em></div>
      <div className="vz-row vz-li" style={{ "--k": 2 }}><span>GST rate · 18%</span><em className="pill ok">OK</em></div>
      <i className="vz-scan" />
    </div>
    <span className="vz-shield"><i className="fa-solid fa-shield-halved" /></span>
  </div>
);

const features = [
  { title: "GST Billing & Invoicing", icon: "fa-file-invoice-dollar", Viz: VzInvoice,
    points: ["Create GST invoices", "Auto-calculate taxes", "E-Way bill generation"], footer: "Faster billing, fewer mistakes" },
  { title: "Accounting & Ledger", icon: "fa-book-open", Viz: VzLedger,
    points: ["Track expense & income", "Manage ledgers", "Bank statement import with auto-matching (Premium)"], footer: "Complete financial reports" },
  { title: "Multi-User Access", icon: "fa-users", Viz: VzTeam,
    points: ["Role-based permissions", "Activity log of who changed what", "Read-only link for your accountant (Premium)"], footer: "Collaborate securely with your team" },
  { title: "Insights & Reports", icon: "fa-chart-line", Viz: VzChart,
    points: ["Sales analysis", "Profit & loss report", "Customizable dashboard"], footer: "Make smarter business decisions" },
  { title: "Payment Tracking", icon: "fa-wallet", Viz: VzPay,
    points: ["One-tap WhatsApp follow-ups", "Automatic reminders before and after due date (Premium)", "UPI QR and bank details on every invoice"], footer: "Never miss a payment" },
  { title: "GST Filing Helper", icon: "fa-file-shield", badge: "New", Viz: VzGst,
    points: ["GSTR-1 and GSTR-3B figures by month", "Due dates and a pre-filing check", "Download CSVs for your CA"], footer: "File with confidence" },
  { title: "Ask Your Books", icon: "fa-comments", badge: "New", Viz: VzChat,
    points: ["“Who owes me the most?”, in your own words", "Type it or say it, in English or Hindi", "Daily summary of dues and collections (Premium)"], footer: "Answers without opening a report" },
  { title: "Cloud Backup", icon: "fa-cloud-arrow-up", Viz: VzCloud,
    points: ["Automatic backups", "Data encryption", "Access from any device"], footer: "Your data is always safe" },
  { title: "AI Smart Fill & Voice", icon: "fa-wand-magic-sparkles", badge: "New", Viz: VzFill,
    points: ["Invoice from a WhatsApp message or bill photo", "Scan a bill into expenses (Premium)", "Just speak it, in English or Hindi (Premium)"], footer: "From message to invoice in seconds" },
  { title: "Smart Insights", icon: "fa-brain", badge: "New", Viz: VzInsight,
    points: ["Late-payer score for every customer", "Cash-flow forecast", "Ask in plain English, like “unpaid this month”"], footer: "Know who pays late before it hurts" },
  { title: "Mistake-Proof Invoices", icon: "fa-shield-halved", badge: "New", Viz: VzGuard,
    points: ["Catches wrong GST, duplicates and missing details", "Health scan of saved invoices", "Expiry and due-date reminders"], footer: "Fewer errors, fewer notices" },
];
const N = features.length;
const two = (n) => String(n).padStart(2, "0");

const LandingPageFive = () => {
  const reduce = useReducedMotion();
  const board = useRef(null);
  const rail = useRef(null);
  const inView = useInView(board, { amount: 0.35 });
  const [idx, setIdx] = useState(0);
  const [auto, setAuto] = useState(true);       // pages turn by themselves until the visitor takes over
  const [held, setHeld] = useState(false);      // paused while the pointer or keyboard is on the board

  const go = (i, manual = true) => { setIdx((i + N) % N); if (manual) setAuto(false); };
  const running = auto && inView && !held && !reduce;

  // keep the chosen row (or, on phones, chip) in view inside the index
  useEffect(() => {
    const r = rail.current;
    const el = r?.children[idx];
    if (!r || !el) return;
    if (r.scrollWidth > r.clientWidth + 4) r.scrollTo({ left: el.offsetLeft - (r.clientWidth - el.clientWidth) / 2, behavior: reduce ? "auto" : "smooth" });
  }, [idx, reduce]);

  const onKey = (e) => {
    const next = { ArrowDown: idx + 1, ArrowRight: idx + 1, ArrowUp: idx - 1, ArrowLeft: idx - 1, Home: 0, End: N - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    go(next);
    rail.current?.children[(next + N) % N]?.focus();
  };

  return (
    <section id="features" className="lp-section fx-section" aria-labelledby="fx-title">
      <div className="lp-container">
        <Reveal className="lp-section-head">
          <span className="lp-eyebrow">Features</span>
          <h2 id="fx-title">Everything you need to run your books</h2>
          <p>
            From the first invoice to the final report — one platform that keeps
            your business compliant, organised and paid on time.
          </p>
        </Reveal>

        <Reveal y={26}>
          <div
            ref={board}
            className={`fx-board ${running ? "" : "is-paused"} ${auto && !reduce ? "has-auto" : ""}`}
            onPointerEnter={() => setHeld(true)}
            onPointerLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
          >
            {/* the index: a ledger's table of contents */}
            <div className="fx-index" ref={rail} role="tablist" aria-label="Features" aria-orientation="vertical" onKeyDown={onKey}>
              {features.map((f, i) => (
                <button
                  key={f.title}
                  type="button"
                  role="tab"
                  id={`fx-tab-${i}`}
                  aria-selected={i === idx}
                  aria-controls={`fx-page-${i}`}
                  tabIndex={i === idx ? 0 : -1}
                  className={`fx-row ${i === idx ? "on" : ""} ${i < idx ? "past" : ""}`}
                  onClick={() => go(i)}
                >
                  <span className="fx-no">{two(i + 1)}</span>
                  <span className="fx-rico"><i className={`fa-solid ${f.icon}`} aria-hidden="true" /></span>
                  <span className="fx-rname">{f.title}</span>
                  {f.badge && <em className="fx-rnew">{f.badge}</em>}
                </button>
              ))}
            </div>

            {/* the page */}
            <div className="fx-book">
              <span className="fx-ribbon" aria-hidden="true" />
              <span key={idx} className="fx-progress" onAnimationEnd={() => running && go(idx + 1, false)} aria-hidden="true" />
              <div className="fx-pages">
                {features.map((f, i) => (
                  <article key={f.title} id={`fx-page-${i}`} role="tabpanel" aria-labelledby={`fx-tab-${i}`} aria-hidden={i !== idx} className={`fx-page ${i === idx ? "on" : ""}`}>
                    <header className="fx-phead">
                      <span className="fx-pico"><i className={`fa-solid ${f.icon}`} aria-hidden="true" /></span>
                      <div>
                        <span className="fx-pno">Page {two(i + 1)} of {two(N)}{f.badge && <em>{f.badge}</em>}</span>
                        <h3>{f.title}</h3>
                      </div>
                    </header>
                    <div className="fx-viz"><f.Viz /></div>
                    <ul className="fx-points">
                      {f.points.map((p, k) => <li key={p} style={{ "--k": k }}><i className="fa-solid fa-check" aria-hidden="true" />{p}</li>)}
                    </ul>
                    <p className="fx-foot"><i className="fa-solid fa-feather-pointed" aria-hidden="true" />{f.footer}</p>
                  </article>
                ))}
              </div>
              <div className="fx-pager">
                <button type="button" onClick={() => go(idx - 1)} aria-label="Previous feature"><i className="fa-solid fa-arrow-left" /></button>
                <span aria-hidden="true">{two(idx + 1)} / {two(N)}</span>
                <button type="button" onClick={() => go(idx + 1)} aria-label="Next feature"><i className="fa-solid fa-arrow-right" /></button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};

export default LandingPageFive;

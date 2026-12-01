import React, { useContext, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Reveal from "../shared/Reveal";
import { Context } from "../../context/Context";

const modes = [
  {
    key: "message",
    label: "Paste a message",
    icon: "fa-comment-dots",
    plan: "Standard & Premium",
    title: "Got the order on WhatsApp? Paste it.",
    text: "Copy the customer's message into Smart Fill. Bookwise finds the customer, the items, the prices and the GST, and you review before saving.",
    input: { kind: "text", lines: ["Bill to Sharma Traders", "2 x Blue Widget @ 500", "Consulting - 5000", "GST 18%, due in 15 days"] },
  },
  {
    key: "photo",
    label: "Snap a bill",
    icon: "fa-camera",
    plan: "Standard & Premium",
    title: "Handwritten list or paper bill? Take a photo.",
    text: "Upload a photo or PDF of a bill, an estimate or a handwritten list. It is read once to fill the invoice and is not stored.",
    input: { kind: "photo", lines: ["Photo or PDF", "Up to 5 MB", "JPG · PNG · WebP · PDF"] },
  },
  {
    key: "voice",
    label: "Just speak",
    icon: "fa-microphone",
    plan: "Premium",
    title: "Hands full? Say it out loud.",
    text: "Tap the mic and describe the invoice in English or Hindi. Perfect for the shop floor, the road or the warehouse.",
    input: { kind: "voice", lines: ["“Bill Sharma Traders, two blue widgets at five hundred, consulting five thousand, eighteen percent GST.”"] },
  },
];

const draft = [
  { name: "Blue Widget", qty: "2", amt: "₹1,000" },
  { name: "Consulting", qty: "1", amt: "₹5,000" },
];

const AiShowcase = () => {
  const { setShowLoginPopUp } = useContext(Context);
  const [active, setActive] = useState(0);
  const m = modes[active];

  return (
    <section id="smart-fill" className="lp-section lp-ai">
      <div className="lp-container">
        <Reveal className="lp-section-head">
          <span className="lp-eyebrow lp-eyebrow-light">New · Smart Fill</span>
          <h2>Type it. Snap it. Say it. It's an invoice.</h2>
          <p>Stop retyping orders into forms. Give Bookwise the message, the photo or your voice and get a ready-to-review GST invoice.</p>
        </Reveal>

        <div className="lp-ai-tabs" role="tablist" aria-label="Ways to create an invoice">
          {modes.map((x, i) => (
            <button
              key={x.key}
              type="button"
              role="tab"
              aria-selected={active === i}
              className={`lp-ai-tab ${active === i ? "on" : ""}`}
              onClick={() => setActive(i)}
            >
              <i className={`fa-solid ${x.icon}`} /> {x.label}
            </button>
          ))}
        </div>

        <div className="lp-ai-stage">
          <AnimatePresence mode="wait">
            <motion.div
              key={m.key}
              className="lp-ai-copy"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <span className="lp-ai-plan">{m.plan}</span>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
              <ul>
                <li><i className="fa-solid fa-check" /> You always review before anything is saved</li>
                <li><i className="fa-solid fa-check" /> Matches your saved customers and items</li>
                <li><i className="fa-solid fa-check" /> Adds the right CGST / SGST / IGST</li>
              </ul>
              <button type="button" className="lp-btn lp-btn-white" onClick={() => setShowLoginPopUp(true)}>
                Try Smart Fill <i className="fa-solid fa-arrow-right" />
              </button>
            </motion.div>
          </AnimatePresence>

          <div className="lp-ai-demo" aria-hidden="true">
            <div className="lp-ai-box">
              <small>{m.input.kind === "voice" ? "You say" : m.input.kind === "photo" ? "You upload" : "You paste"}</small>
              {m.input.kind === "voice" && (
                <div className="lp-wave">{Array.from({ length: 18 }).map((_, i) => <i key={i} style={{ animationDelay: `${i * 0.07}s` }} />)}</div>
              )}
              {m.input.kind === "photo" && <div className="lp-photo"><i className="fa-solid fa-file-image" /></div>}
              {m.input.lines.map((l) => <p key={l}>{l}</p>)}
            </div>

            <div className="lp-ai-arrow"><i className="fa-solid fa-wand-magic-sparkles" /></div>

            <div className="lp-ai-box lp-ai-out">
              <small>Bookwise drafts</small>
              <strong>Sharma Traders</strong>
              {draft.map((d) => (
                <div className="lp-ai-row" key={d.name}><span>{d.name} × {d.qty}</span><span>{d.amt}</span></div>
              ))}
              <div className="lp-ai-row"><span>GST 18%</span><span>₹1,080</span></div>
              <div className="lp-ai-row lp-ai-total"><span>Total</span><span>₹7,080</span></div>
              <em>Due in 15 days · ready to review</em>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AiShowcase;

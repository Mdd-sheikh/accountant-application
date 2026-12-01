import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Reveal from "../shared/Reveal";

const faqs = [
  {
    q: "Is Bookwise free to use?",
    a: "Yes. You can create unlimited GST invoices, download them as PDF and share them with customers at no cost.",
  },
  {
    q: "Can I create GST invoices with Bookwise?",
    a: "Yes. Bookwise supports GST tax invoices with CGST, SGST and IGST calculations. You can add your GSTIN, your customer's GSTIN and HSN codes.",
  },
  {
    q: "Can I download an invoice as PDF?",
    a: "Yes. Every invoice can be downloaded as a professional PDF that carries your company logo and signature.",
  },
  {
    q: "Does Bookwise work on mobile?",
    a: "Yes. Bookwise works on phones, tablets and desktop browsers — no app install required.",
  },
];

const Faq = () => {
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" className="lp-section lp-section-alt">
      <div className="lp-container lp-faq-wrap">
        <Reveal className="lp-section-head">
          <span className="lp-eyebrow">FAQ</span>
          <h2>Questions, answered</h2>
          <p>Can't find what you're looking for? Reach us on the <a href="/contact">contact page</a>.</p>
        </Reveal>

        <div className="lp-faq-list">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <Reveal key={f.q} delay={i * 0.06} y={16} className={`lp-faq-item ${isOpen ? "open" : ""}`}>
                <button
                  type="button"
                  className="lp-faq-q"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? -1 : i)}
                >
                  <span>{f.q}</span>
                  <motion.i
                    className="fa-solid fa-plus"
                    animate={{ rotate: isOpen ? 45 : 0 }}
                    transition={{ duration: 0.25 }}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      className="lp-faq-a"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                    >
                      <p>{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Faq;

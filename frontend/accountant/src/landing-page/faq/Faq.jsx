import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Reveal from "../shared/Reveal";

const faqs = [
  {
    q: "Is Bookwise free to use?",
    a: "You can start free with 10 invoices to try everything out. When you need more, Standard gives you 100 invoices a month and Premium is unlimited. See the pricing section for the details.",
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
  {
    q: "What is Smart Fill?",
    a: "Smart Fill creates an invoice draft from a pasted message (like a WhatsApp order) or a photo or PDF of a bill. It picks out the customer, items, prices and GST. You review and edit everything before saving. It is available on the Standard and Premium plans.",
  },
  {
    q: "Can I create an invoice by speaking?",
    a: "Yes, on the Premium plan. Tap the mic, describe the invoice in English or Hindi, and Bookwise drafts it for you to review. The recording is used only to read the invoice and is not stored.",
  },
  {
    q: "Does Bookwise tell me which customers pay late?",
    a: "Yes. Bookwise scores each customer on how they have paid in the past and forecasts your cash flow, so you can follow up early. It also checks invoices for common GST mistakes and duplicates before you send them.",
  },
  {
    q: "Can my team use it?",
    a: "Yes. Standard includes 2 team members and Premium includes 10, each with their own login and role-based permissions.",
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

import React from "react";
import { motion } from "framer-motion";

/** Shared hero used by every public sub-page. */
const PageHero = ({ eyebrow, title, lead, children }) => (
  <section className="lp-page-hero">
    <div className="lp-hero-grid" aria-hidden="true" />
    <div className="lp-blob lp-blob-1" aria-hidden="true" />
    <div className="lp-blob lp-blob-2" aria-hidden="true" />
    <div className="lp-container">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="lp-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {lead && <p className="lp-lead">{lead}</p>}
        {children}
      </motion.div>
    </div>
  </section>
);

export default PageHero;

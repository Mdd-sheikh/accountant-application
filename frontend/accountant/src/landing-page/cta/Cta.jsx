import React, { useContext } from "react";
import { motion } from "framer-motion";
import Reveal from "../shared/Reveal";
import { Context } from "../../context/Context";

const Cta = () => {
  const { setShowLoginPopUp } = useContext(Context);

  return (
    <section className="lp-cta-section">
      <div className="lp-container">
        <Reveal className="lp-cta">
          <div className="lp-cta-glow" aria-hidden="true" />
          <h2>Ready to simplify your billing?</h2>
          <p>Create GST invoices from a message, a photo or your voice, and get paid faster. Free to start, no credit card needed.</p>
          <motion.button
            className="lp-btn lp-btn-white lp-btn-lg"
            onClick={() => setShowLoginPopUp(true)}
            whileHover={{ y: -2, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
          >
            Get started free <i className="fa-solid fa-arrow-right" />
          </motion.button>
        </Reveal>
      </div>
    </section>
  );
};

export default Cta;

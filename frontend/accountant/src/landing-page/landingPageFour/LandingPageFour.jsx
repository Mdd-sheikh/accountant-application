import React, { useContext } from "react";
import { motion } from "framer-motion";
import Reveal from "../shared/Reveal";
import { Context } from "../../context/Context";

const businessList = [
  { title: "E-Commerce", icon: "fa-bag-shopping" },
  { title: "Hardware", icon: "fa-screwdriver-wrench" },
  { title: "Electronics", icon: "fa-laptop" },
  { title: "Jewellery", icon: "fa-gem" },
  { title: "Supermarkets", icon: "fa-store" },
  { title: "Grocery", icon: "fa-cart-shopping" },
  { title: "Medical", icon: "fa-briefcase-medical" },
  { title: "Lifestyle", icon: "fa-spa" },
  { title: "Fashion", icon: "fa-shirt" },
];

const grid = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};
const item = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

const LandingPageFour = () => {
  const { setShowLoginPopUp } = useContext(Context);

  return (
    <section id="industries" className="lp-section">
      <div className="lp-container">
        <Reveal className="lp-section-head">
          <span className="lp-eyebrow">Industries</span>
          <h2>Made for every type of business</h2>
          <p>Accurate, compliant and hassle-free GST billing — whatever you sell.</p>
        </Reveal>

        <motion.div
          className="lp-biz-grid"
          variants={grid}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-60px" }}
        >
          {businessList.map((b) => (
            <motion.button
              type="button"
              className="lp-biz-card"
              key={b.title}
              variants={item}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowLoginPopUp(true)}
            >
              <span className="lp-biz-left">
                <span className="lp-biz-icon"><i className={`fa-solid ${b.icon}`} /></span>
                {b.title}
              </span>
              <i className="fa-solid fa-arrow-right lp-biz-arrow" />
            </motion.button>
          ))}
        </motion.div>

        <Reveal className="lp-center" delay={0.1}>
          <a href="#features" className="lp-btn lp-btn-outline lp-btn-lg">Explore all features</a>
        </Reveal>
      </div>
    </section>
  );
};

export default LandingPageFour;

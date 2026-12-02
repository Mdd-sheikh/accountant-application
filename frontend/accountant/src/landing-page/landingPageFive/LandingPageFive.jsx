import React from "react";
import { motion } from "framer-motion";
import Reveal from "../shared/Reveal";

const features = [
  {
    title: "GST Billing & Invoicing",
    icon: "fa-file-invoice-dollar",
    points: ["Create GST invoices", "Auto-calculate taxes", "E-Way bill generation"],
    footer: "Faster billing, fewer mistakes",
  },
  {
    title: "Accounting & Ledger",
    icon: "fa-book-open",
    points: ["Track expense & income", "Manage ledgers", "Bank statement import with auto-matching (Premium)"],
    footer: "Complete financial reports",
  },
  {
    title: "Multi-User Access",
    icon: "fa-users",
    points: ["Role-based permissions", "Activity log of who changed what", "Read-only link for your accountant (Premium)"],
    footer: "Collaborate securely with your team",
  },
  {
    title: "Insights & Reports",
    icon: "fa-chart-line",
    points: ["Sales analysis", "Profit & loss report", "Customizable dashboard"],
    footer: "Make smarter business decisions",
  },
  {
    title: "Payment Tracking",
    icon: "fa-wallet",
    points: ["One-tap WhatsApp follow-ups", "Automatic reminders before and after due date (Premium)", "UPI QR and bank details on every invoice"],
    footer: "Never miss a payment",
  },
  {
    title: "GST Filing Helper",
    icon: "fa-file-shield",
    badge: "New",
    points: ["GSTR-1 and GSTR-3B figures by month", "Due dates and a pre-filing check", "Download CSVs for your CA"],
    footer: "File with confidence",
  },
  {
    title: "Ask Your Books",
    icon: "fa-comments",
    badge: "New",
    points: ["“Who owes me the most?”, in your own words", "Type it or say it, in English or Hindi", "Daily summary of dues and collections (Premium)"],
    footer: "Answers without opening a report",
  },
  {
    title: "Cloud Backup",
    icon: "fa-cloud-arrow-up",
    points: ["Automatic backups", "Data encryption", "Access from any device"],
    footer: "Your data is always safe",
  },
  {
    title: "AI Smart Fill & Voice",
    icon: "fa-wand-magic-sparkles",
    badge: "New",
    points: ["Invoice from a WhatsApp message or bill photo", "Scan a bill into expenses (Premium)", "Just speak it, in English or Hindi (Premium)"],
    footer: "From message to invoice in seconds",
  },
  {
    title: "Smart Insights",
    icon: "fa-brain",
    badge: "New",
    points: ["Late-payer score for every customer", "Cash-flow forecast", "Ask in plain English, like “unpaid this month”"],
    footer: "Know who pays late before it hurts",
  },
  {
    title: "Mistake-Proof Invoices",
    icon: "fa-shield-halved",
    badge: "New",
    points: ["Catches wrong GST, duplicates and missing details", "Health scan of saved invoices", "Expiry and due-date reminders"],
    footer: "Fewer errors, fewer notices",
  },
];

const grid = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};
const card = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
};

const LandingPageFive = () => (
  <section id="features" className="lp-section">
    <div className="lp-container">
      <Reveal className="lp-section-head">
        <span className="lp-eyebrow">Features</span>
        <h2>Everything you need to run your books</h2>
        <p>
          From the first invoice to the final report — one platform that keeps
          your business compliant, organised and paid on time.
        </p>
      </Reveal>

      <motion.div
        className="lp-feature-grid"
        variants={grid}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-80px" }}
      >
        {features.map((item) => (
          <motion.article
            className="lp-feature-card"
            key={item.title}
            variants={card}
            whileHover={{ y: -6 }}
          >
            <div className="lp-feature-icon">
              <i className={`fa-solid ${item.icon}`} />
            </div>
            {item.badge && <span className="lp-feature-badge">{item.badge}</span>}
            <h3>{item.title}</h3>
            <ul>
              {item.points.map((p) => (
                <li key={p}><i className="fa-solid fa-check" />{p}</li>
              ))}
            </ul>
            <p className="lp-feature-foot">{item.footer}</p>
          </motion.article>
        ))}
      </motion.div>
    </div>
  </section>
);

export default LandingPageFive;

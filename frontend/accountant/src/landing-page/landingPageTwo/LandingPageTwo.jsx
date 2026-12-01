import React, { useContext } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import './LandingPageTwo.css'
import { Context } from '../../context/Context'
import CountUp from '../shared/CountUp'

const bars = [45, 65, 40, 80, 55, 90, 70, 85, 60, 95, 72, 88];

const invoices = [
    { name: 'Pixel Studio Co.', amount: '₹3,20,000', status: 'paid' },
    { name: 'NovaTech Pvt. Ltd.', amount: '₹1,75,000', status: 'pending' },
    { name: 'Bloom Agency', amount: '₹85,000', status: 'draft' },
];

const titleWords = [
    { text: 'Invoice' }, { text: 'smarter.' }, { text: 'Get', br: true },
    { text: 'paid' }, { text: 'faster.', accent: true },
];

const container = {
    hidden: {},
    show: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } },
};
const rise = {
    hidden: { opacity: 0, y: 24 },
    show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

const LandingPageTwo = () => {
    const { setShowLoginPopUp } = useContext(Context)
    const reduce = useReducedMotion()

    const float = (dist, dur, delay = 0) =>
        reduce ? {} : {
            animate: { y: [0, -dist, 0] },
            transition: { duration: dur, repeat: Infinity, ease: 'easeInOut', delay },
        }

    return (
        <section id="hero" className="lp-hero">
            <div className="lp-hero-grid" aria-hidden="true" />
            <div className="lp-blob lp-blob-1" aria-hidden="true" />
            <div className="lp-blob lp-blob-2" aria-hidden="true" />

            <div className="lp-container lp-hero-inner">
                {/* LEFT */}
                <motion.div className="lp-hero-left" variants={container} initial="hidden" animate="show">
                    <motion.div className="lp-badge" variants={rise}>
                        <span className="lp-badge-dot" />
                        Free GST invoicing for Indian businesses
                    </motion.div>

                    <h1 className="lp-hero-title">
                        {titleWords.map((w, i) => (
                            <React.Fragment key={i}>
                                {w.br && <br />}
                                <motion.span
                                    variants={rise}
                                    className={`lp-word ${w.accent ? 'lp-accent-word' : ''}`}
                                >
                                    {w.text}
                                </motion.span>{' '}
                            </React.Fragment>
                        ))}
                    </h1>

                    <motion.p className="lp-hero-desc" variants={rise}>
                        Bookwise simplifies GST billing so you can focus on what matters.
                        Create professional invoices, track payments, and manage your
                        finances — all in one elegant workspace.
                    </motion.p>

                    <motion.div className="lp-hero-actions" variants={rise}>
                        <motion.button
                            className="lp-btn lp-btn-primary lp-btn-lg"
                            onClick={() => setShowLoginPopUp(true)}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.97 }}
                        >
                            Start for Free <i className="fa-solid fa-arrow-right" />
                        </motion.button>
                        <motion.a
                            href="#how-it-works"
                            className="lp-btn lp-btn-ghost lp-btn-lg"
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.97 }}
                        >
                            <i className="fa-solid fa-circle-play" /> See how it works
                        </motion.a>
                    </motion.div>

                    <motion.div className="lp-social-proof" variants={rise}>
                        <ul className="lp-trust">
                            <li><i className="fa-solid fa-circle-check" /> GST-compliant invoices</li>
                            <li><i className="fa-solid fa-circle-check" /> PDF in one click</li>
                            <li><i className="fa-solid fa-circle-check" /> Free to start</li>
                        </ul>
                    </motion.div>
                </motion.div>

                {/* RIGHT — dashboard preview */}
                <motion.div
                    className="lp-hero-right"
                    initial={reduce ? false : { opacity: 0, y: 40, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                >
                    <motion.div className="lp-chip lp-chip-1" {...float(8, 4)}>
                        <span className="lp-chip-icon lp-green"><i className="fa-solid fa-check" /></span>
                        <div><strong>Payment received</strong><small>₹12,400 · just now</small></div>
                    </motion.div>

                    <motion.div className="lp-chip lp-chip-2" {...float(10, 5, 0.8)}>
                        <span className="lp-chip-icon lp-blue"><i className="fa-solid fa-file-invoice" /></span>
                        <div><strong>GST invoice ready</strong><small>PDF downloaded</small></div>
                    </motion.div>

                    <div className="lp-dashboard">
                        <div className="lp-dash-top">
                            <i /><i /><i />
                            <span>bookwise.app / dashboard</span>
                        </div>

                        <div className="lp-dash-body">
                            <div className="lp-dash-stats">
                                <div className="lp-dash-stat">
                                    <p>Revenue</p>
                                    <h3>₹<CountUp to={48.3} decimals={1} suffix="L" /></h3>
                                    <span>+18.4% this month</span>
                                </div>
                                <div className="lp-dash-stat">
                                    <p>Invoices</p>
                                    <h3><CountUp to={142} /></h3>
                                    <span>+6 this week</span>
                                </div>
                                <div className="lp-dash-stat">
                                    <p>Overdue</p>
                                    <h3>₹<CountUp to={12400} /></h3>
                                    <span className="lp-warn">2 invoices</span>
                                </div>
                            </div>

                            <div className="lp-dash-chart">
                                <p>Revenue — last 12 months</p>
                                <div className="lp-bars">
                                    {bars.map((h, i) => (
                                        <motion.div
                                            key={i}
                                            className={`lp-bar ${i > 9 ? 'active' : ''}`}
                                            initial={reduce ? false : { height: 0 }}
                                            animate={{ height: `${h}%` }}
                                            transition={{ duration: 0.8, delay: 0.7 + i * 0.05, ease: 'easeOut' }}
                                        />
                                    ))}
                                </div>
                            </div>

                            <div className="lp-dash-list">
                                {invoices.map((inv, i) => (
                                    <motion.div
                                        className="lp-dash-row"
                                        key={inv.name}
                                        initial={reduce ? false : { opacity: 0, x: 16 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 1.2 + i * 0.15 }}
                                    >
                                        <span>{inv.name}</span>
                                        <span>{inv.amount}</span>
                                        <span className={`lp-status lp-status-${inv.status}`}>{inv.status}</span>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    )
}

export default LandingPageTwo;

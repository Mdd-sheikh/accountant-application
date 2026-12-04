import React, { useContext, useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import './LandingPageTwo.css'
import { Context } from '../../context/Context'
import HeroDemo from './HeroDemo'


const rotating = ['WhatsApp message', 'photo of a bill', 'voice note', 'few taps'];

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
    const [wordIdx, setWordIdx] = useState(0)

    // the last words of the headline rotate; nothing moves for people who prefer reduced motion
    useEffect(() => {
        if (reduce) return
        let t
        const start = () => {
            if (t) return
            cleanup()
            clearTimeout(fallback)
            t = setInterval(() => setWordIdx((i) => (i + 1) % rotating.length), 2600)
        }
        // Wait for the first scroll, tap, key press or mouse move (or 15 s). Changing the headline
        // during load makes it count as a late "largest paint", which makes the page look slow to Google.
        const events = ['scroll', 'pointerdown', 'keydown', 'mousemove', 'touchstart']
        const cleanup = () => events.forEach((e) => window.removeEventListener(e, start))
        events.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }))
        const fallback = setTimeout(start, 15000)
        return () => { cleanup(); clearTimeout(fallback); clearInterval(t) }
    }, [reduce])


    return (
        <section id="hero" className="lp-hero">
            <div className="lp-hero-grid" aria-hidden="true" />
            <div className="lp-blob lp-blob-1" aria-hidden="true" />
            <div className="lp-blob lp-blob-2" aria-hidden="true" />

            <div className="lp-container lp-hero-inner">
                {/* LEFT */}
                <motion.div className="lp-hero-left" variants={container} initial={false} animate="show">   {/* shown straight away: text that starts invisible makes the page look slow */}
                    <motion.div className="lp-badge" variants={rise}>
                        <span className="lp-badge-dot" />
                        New: create invoices from a message, a photo or your voice
                    </motion.div>

                    <motion.h1 className="lp-hero-title" variants={rise}>
                        Create GST invoices
                        <br />
                        from a{' '}
                        <span className="lp-rotor" aria-live="polite">
                            <AnimatePresence mode="wait" initial={false}>
                                <motion.span
                                    key={rotating[wordIdx]}
                                    className="lp-accent-word lp-rotor-word"
                                    initial={reduce ? false : { opacity: 0, y: 18 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={reduce ? undefined : { opacity: 0, y: -18 }}
                                    transition={{ duration: 0.35, ease: 'easeOut' }}
                                >
                                    {rotating[wordIdx]}
                                </motion.span>
                            </AnimatePresence>
                        </span>
                    </motion.h1>

                    <motion.p className="lp-hero-desc" variants={rise}>
                        Bookwisely is GST billing built for Indian businesses. Paste a WhatsApp
                        order, snap a bill or just speak, and get a ready-to-send invoice. Then
                        track payments, spot late payers and manage your books in one workspace.
                    </motion.p>

                    <motion.ul className="lp-hero-pills" variants={rise} aria-label="Ways to create an invoice">
                        <li><i className="fa-solid fa-comment-dots" /> Paste a message</li>
                        <li><i className="fa-solid fa-camera" /> Snap a bill</li>
                        <li><i className="fa-solid fa-microphone" /> Just speak</li>
                    </motion.ul>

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

                    <motion.p className="lp-hero-note" variants={rise}>
                        <i className="fa-solid fa-lock" /> No credit card needed · Free plan includes 10 invoices
                    </motion.p>

                    <motion.div className="lp-social-proof" variants={rise}>
                        <ul className="lp-trust">
                            <li><i className="fa-solid fa-circle-check" /> GST-compliant invoices</li>
                            <li><i className="fa-solid fa-circle-check" /> Invoice from message, photo or voice</li>
                            <li><i className="fa-solid fa-circle-check" /> Free to start</li>
                        </ul>
                    </motion.div>
                </motion.div>

                {/* RIGHT — animated product demo */}
                <HeroDemo />
            </div>
        </section>
    )
}

export default LandingPageTwo;

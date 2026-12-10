import React, { useContext } from 'react'
import './LandingPageTwo.css'
import './HeroShowcase.css'
import { Context } from '../../context/Context'
import { cdnUrl, cdnSrcSet, HERO_DESKTOP, HERO_MOBILE, HERO_DESKTOP_WIDTHS, HERO_MOBILE_WIDTHS, HERO_DESKTOP_SIZES, HERO_MOBILE_SIZES } from '../../utils/cdn'

const points = [
    'GST invoices in under a minute',
    'Create from a WhatsApp message, a bill photo or your voice',
    'Counter billing, purchases, expenses and receipts',
    'GST filing data and reports, ready when you need them',
    'Free plan with 10 invoices · paid plans from ₹75 a month',
]

const LandingPageTwo = () => {
    const { setShowLoginPopUp } = useContext(Context)

    return (
        <section id="hero" className="hs">
            <div className="lp-container">
                <h1 className="hs-title">
                    <span className="hs-title-dark">GST Billing Software in India —</span>
                    <span className="hs-title-accent">Your New Staff Can Bill on Day One</span>
                </h1>

                <div className="hs-grid">
                    {/* LEFT: copy */}
                    <div className="hs-copy">
                        <p className="hs-lead">
                            Most billing software is built for the accountant. Bookwisely is built for the person standing at the counter.
                        </p>
                        <p className="hs-desc">
                            GST billing, items and full accounts in one place, on web and mobile. Nothing to install.
                            No shortcuts to memorise. Paste a WhatsApp order, snap a bill or just speak, and your invoice is ready to send.
                        </p>

                        <ul className="hs-points" aria-label="What you get">
                            {points.map((p) => (
                                <li key={p}><i className="fa-solid fa-circle-check" aria-hidden="true" /><span>{p}</span></li>
                            ))}
                        </ul>

                        <div className="hs-actions">
                            <button type="button" className="hs-btn hs-btn-primary" onClick={() => setShowLoginPopUp(true)}>
                                Start Free Trial
                            </button>
                            <a href="#how-it-works" className="hs-btn hs-btn-ghost">See how it works</a>
                        </div>
                        <p className="hs-note"><i className="fa-solid fa-lock" aria-hidden="true" /> No credit card needed</p>
                    </div>

                    {/* RIGHT: your real dashboard on a laptop and a phone */}
                    <div className="hs-devices">
                        <div className="hs-laptop">
                            <div className="hs-laptop-screen">
                                <img
                                    src={cdnUrl(HERO_DESKTOP, 800)}
                                    srcSet={cdnSrcSet(HERO_DESKTOP, HERO_DESKTOP_WIDTHS)}
                                    sizes={HERO_DESKTOP_SIZES}
                                    alt="Bookwisely dashboard on a laptop: sales, received, outstanding and GST payable"
                                    width="1390" height="868" fetchPriority="high" decoding="async"
                                />
                            </div>
                            <div className="hs-laptop-base" aria-hidden="true"><span /></div>
                        </div>
                        <div className="hs-phone">
                            <div className="hs-phone-screen">
                                <img
                                    src={cdnUrl(HERO_MOBILE, 320)}
                                    srcSet={cdnSrcSet(HERO_MOBILE, HERO_MOBILE_WIDTHS)}
                                    sizes={HERO_MOBILE_SIZES}
                                    alt="Bookwisely dashboard on a phone"
                                    width="404" height="870" decoding="async"
                                />
                            </div>
                            <span className="hs-phone-notch" aria-hidden="true" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}

export default LandingPageTwo;

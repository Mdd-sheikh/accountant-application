import React, { useContext } from "react";
import "./Footer.css";
import { Link } from "react-router-dom";
import { assests } from "../../assets/assests";
import { Context } from "../../context/Context";

const Footer = () => {
    const { setShowLoginPopUp } = useContext(Context);

    return (
        <footer className="footer">
            <div className="section-inner">

                {/* CALL TO ACTION */}
                <div className="footer-cta">
                    <div>
                        <h3>Ready to send your next invoice in seconds?</h3>
                        <p>Create GST invoices from a message, a photo or your voice. Free to start.</p>
                    </div>
                    <button type="button" className="footer-cta-btn" onClick={() => setShowLoginPopUp && setShowLoginPopUp(true)}>
                        Get started free <i className="fa-solid fa-arrow-right" />
                    </button>
                </div>

                {/* TOP */}
                <div className="footer-top">

                    {/* BRAND */}
                    <div className="footer-brand">
<<<<<<< HEAD
                        <img src={assests.logo} width="84" height="84" alt="Bookwise Logo" className="footer-logo" />
=======
                        <img src={assests.logo} alt="Bookwisely Logo" className="footer-logo" />
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6

                        <p className="footer-tagline">
                            The modern invoice billing platform built for businesses who
                            value speed, clarity, and getting paid on time.
                        </p>

                        <ul className="footer-badges">
                            <li><i className="fa-solid fa-shield-halved" /> GST ready</li>
                            <li><i className="fa-brands fa-whatsapp" /> WhatsApp sharing</li>
                            <li><i className="fa-solid fa-microphone" /> Voice invoices</li>
                        </ul>
                    </div>

                    {/* PRODUCT */}
                    <nav aria-label="Product">
                        <div className="footer-col-title">Product</div>
                        <ul className="footer-links">
                            <li><a href="/#features">Features</a></li>
                            <li><a href="/#how-it-works">How it works</a></li>
                            <li><Link to="/billing">Pricing</Link></li>
                            <li><a href="/#industries">Industries</a></li>
                            <li><a href="/#faq">FAQ</a></li>
                        </ul>
                    </nav>

                    {/* LEARN */}
                    <nav aria-label="Learn">
                        <div className="footer-col-title">Learn</div>
                        <ul className="footer-links">
                            <li><Link to="/gst_billing">GST billing</Link></li>
                            <li><Link to="/accounting">Accounting</Link></li>
                            <li><Link to="/guides">Guides</Link></li>
                            <li><Link to="/blog">Blog</Link></li>
                            <li><Link to="/resources">Resources</Link></li>
                        </ul>
                    </nav>

                    {/* COMPANY */}
                    <nav aria-label="Company">
                        <div className="footer-col-title">Company</div>
                        <ul className="footer-links">
                            <li><Link to="/about">About</Link></li>
                            <li><Link to="/contact">Contact</Link></li>
                            <li><Link to="/privacy-policy">Privacy Policy</Link></li>
                            <li><Link to="/terms-of-service">Terms of Service</Link></li>
                        </ul>
                    </nav>

                </div>

                {/* BOTTOM */}
                <div className="footer-bottom">
                    <span>© {new Date().getFullYear()} Bookwisely. All rights reserved.</span>
                    <span className="footer-made">Made with <i className="fa-solid fa-heart" aria-label="love" /> in India</span>
                </div>

            </div>
        </footer>
    );
};

export default Footer;

import React from "react";
import "./Footer.css";
import { Link } from "react-router-dom";
import { assests } from "../../assets/assests";

const Footer = () => {
    const toTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

    return (
        <footer className="footer">
            <div className="section-inner">

                {/* MAIN */}
                <div className="footer-top">

                    {/* BRAND */}
                    <div className="footer-brand">
                        <Link to="/" className="footer-logo-link" aria-label="Bookwisely home">
                            <img src={assests.logo} width="84" height="84" alt="Bookwisely" className="footer-logo" />
                        </Link>
                        <p className="footer-tagline">
                            GST billing and accounting for Indian businesses. Create an invoice from a WhatsApp
                            message, a bill photo or your voice, then get paid on time.
                        </p>
                        <a className="footer-mail" href="mailto:support@bookwisely.in">
                            <i className="fa-regular fa-envelope" aria-hidden="true" /> support@bookwisely.in
                        </a>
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
                            <li><Link to="/bookwisely-login">Bookwisely login</Link></li>
                        </ul>
                    </nav>

                    {/* SOLUTIONS */}
                    <nav aria-label="Solutions">
                        <div className="footer-col-title">Solutions</div>
                        <ul className="footer-links">
                            <li><Link to="/free-gst-billing-software">Free GST billing software</Link></li>
                            <li><Link to="/gst-invoice-generator">GST invoice generator</Link></li>
                            <li><Link to="/whatsapp-gst-invoice">WhatsApp GST invoice</Link></li>
                            <li><Link to="/gst-bill-maker-online">GST bill maker online</Link></li>
                            <li><Link to="/gst-billing-software-for-small-business">Billing software for small business</Link></li>
                            <li><Link to="/invoice-app-for-android-iphone">Invoice app for Android and iPhone</Link></li>
                            <li><Link to="/voice-invoice-app">Voice invoice app</Link></li>
                        </ul>
                    </nav>

                    {/* LEARN */}
                    <nav aria-label="Learn">
                        <div className="footer-col-title">Learn</div>
                        <ul className="footer-links">
                            <li><Link to="/gst_billing">GST billing</Link></li>
                            <li><Link to="/accounting">Accounting</Link></li>
                            <li><Link to="/gst-invoice-format">GST invoice format</Link></li>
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
                            <li><Link to="/partner">Partner programme</Link></li>
                            <li><Link to="/privacy-policy">Privacy Policy</Link></li>
                            <li><Link to="/terms-of-service">Terms of Service</Link></li>
                        </ul>
                    </nav>

                </div>

                {/* BOTTOM */}
                <div className="footer-bottom">
                    <span className="footer-copy">© {new Date().getFullYear()} Bookwisely. All rights reserved.</span>
                    <ul className="footer-legal" aria-label="Legal">
                        <li><Link to="/privacy-policy">Privacy</Link></li>
                        <li><Link to="/terms-of-service">Terms</Link></li>
                        <li><Link to="/contact">Contact</Link></li>
                    </ul>
                    <span className="footer-made">Made with <i className="fa-solid fa-heart" aria-label="love" /> in India</span>
                    <button type="button" className="footer-top-btn" onClick={toTop} aria-label="Back to top">
                        <i className="fa-solid fa-arrow-up" />
                    </button>
                </div>

            </div>
        </footer>
    );
};

export default Footer;

import React from "react";
import "./Footer.css";
import { Link } from "react-router-dom";
import { assests } from "../../assets/assests";

const Footer = () => {
    return (
        <footer className="footer">
            <div className="section-inner">

                {/* TOP */}
                <div className="footer-top">

                    {/* BRAND */}
                    <div className="footer-brand">
                        <img
                            src={assests.logo}
                            alt="Bookwise Logo"
                            className="footer-logo"
                        />

                        <p className="footer-tagline">
                            The modern invoice billing platform built for businesses who
                            value speed, clarity, and getting paid on time.
                        </p>
                    </div>

                    {/* COLUMN 1 */}
                    <div>
                        <div className="footer-col-title">Product</div>

                        <ul className="footer-links">
                            <li><Link to="/gst_billing">Features</Link></li>
                            <li><Link to="/accounting">How it Works</Link></li>
                            <li><Link to="/billing">Pricing</Link></li>
                            <li><Link to="/resources">Integrations</Link></li>
                        </ul>
                    </div>

                    {/* COLUMN 2 */}
                    <div>
                        <div className="footer-col-title">Company</div>

                        <ul className="footer-links">
                            <li><Link to="/about">About</Link></li>
                            <li><Link to="/guides">Guides</Link></li>
                            <li><Link to="/contact">Contact</Link></li>
                        </ul>
                    </div>

                    {/* COLUMN 3 */}
                    <div>
                        <div className="footer-col-title">Legal</div>

                        <ul className="footer-links">
                            <li><Link to="/privacy-policy">Privacy Policy</Link></li>
                            <li><Link to="/terms-of-service">Terms of Service</Link></li>
                        </ul>
                    </div>

                </div>

                {/* BOTTOM */}
                <div className="footer-bottom">

                    <span>© 2026 Bookwise. All rights reserved. Made in India.</span>

                </div>

            </div>
        </footer>
    );
};

export default Footer;
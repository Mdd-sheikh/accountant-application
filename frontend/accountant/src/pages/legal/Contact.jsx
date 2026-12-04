import React from "react";
import LegalLayout from "./LegalLayout";
import { SITE } from "../../config/siteConfig";

const Contact = () => (
  <LegalLayout
    eyebrow="Contact"
    title="Contact us"
    lead="Questions, feedback or a problem with your account? We read every message."
    path="/contact"
    updated={false}
  >
    <div className="lp-grid-2" style={{ marginBottom: 32 }}>
      <div className="lp-card">
        <div className="lp-icon-box"><i className="fa-solid fa-envelope" /></div>
        <h3>Email support</h3>
        <p>
          <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>
          <br />We aim to reply within two business days.
        </p>
      </div>
      <div className="lp-card">
        <div className="lp-icon-box"><i className="fa-solid fa-location-dot" /></div>
        <h3>Where we operate</h3>
        <p>{SITE.name} is an online service operated from {SITE.location}, built for Indian businesses.</p>
      </div>
    </div>

    <h2>What to include</h2>
    <ul>
      <li>The email address of your Bookwisely account.</li>
      <li>A short description of what happened and what you expected.</li>
      <li>A screenshot if something looks wrong (please hide sensitive data).</li>
    </ul>

    <h2>Privacy requests</h2>
    <p>
      To access, correct or delete your data, email us from your registered address with the subject "Privacy request".
      See our <a href="/privacy-policy">Privacy Policy</a> for details.
    </p>
  </LegalLayout>
);

export default Contact;

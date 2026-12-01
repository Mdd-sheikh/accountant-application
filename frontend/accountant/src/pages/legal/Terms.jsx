import React from "react";
import LegalLayout from "./LegalLayout";
import { SITE } from "../../config/siteConfig";

const Terms = () => (
  <LegalLayout
    eyebrow="Legal"
    title="Terms of Service"
    lead={`The rules for using ${SITE.name}. Please read them carefully.`}
    path="/terms-of-service"
  >
    <p>
      These Terms govern your use of {SITE.name} (the "Service"). By creating an account or using the site you agree to them.
      If you do not agree, please do not use the Service.
    </p>

    <h2>1. The Service</h2>
    <p>
      {SITE.name} is an online tool for creating GST invoices, managing customers and items, and downloading invoices as PDF files.
      We may add, change or remove features over time.
    </p>

    <h2>2. Your account</h2>
    <ul>
      <li>You must provide accurate information and keep your password confidential.</li>
      <li>You are responsible for all activity under your account.</li>
      <li>You must be at least 18 years old, or otherwise able to form a binding contract.</li>
    </ul>

    <h2>3. Acceptable use</h2>
    <p>You agree not to:</p>
    <ul>
      <li>use the Service for unlawful, fraudulent or misleading purposes, including issuing false invoices;</li>
      <li>attempt to gain unauthorised access to other accounts, our systems or data;</li>
      <li>upload malicious code or interfere with the Service's operation;</li>
      <li>scrape, resell or reverse-engineer the Service except as permitted by law.</li>
    </ul>

    <h2>4. Your content and responsibility</h2>
    <p>
      You own the business data you enter. You grant us a limited licence to store and process it solely to provide the Service.
      You are solely responsible for the accuracy of invoices you issue, including GSTIN, HSN/SAC codes, tax rates and amounts,
      and for your own compliance with tax laws.
    </p>

    <h2>5. Not tax or legal advice</h2>
    <p>
      The Service and our guides provide general information and calculation tools only. They are not tax, accounting or legal advice.
      Tax rules change; verify requirements with the official GST portal or a qualified professional before relying on any output.
    </p>

    <h2>6. Plans and payments</h2>
    <p>
      Some features may be offered under paid plans. Prices shown on the pricing page are in Indian rupees. Where paid plans are billed,
      the applicable charges and billing terms will be shown before you confirm a purchase.
    </p>

    <h2>7. Third-party services</h2>
    <p>The Service uses third-party providers for hosting, storage and GST data lookups. We are not responsible for their availability or accuracy.</p>

    <h2>8. Advertising</h2>
    <p>Public pages of the site may display third-party advertising. We do not endorse advertised products or services.</p>

    <h2>9. Intellectual property</h2>
    <p>The Service, its design, text and software are owned by us or our licensors and protected by law. These Terms do not grant you rights in them beyond using the Service as intended.</p>

    <h2>10. Disclaimer of warranties</h2>
    <p>
      The Service is provided "as is" and "as available". We do not warrant that it will be uninterrupted, error-free or that
      calculations will be suitable for your particular circumstances.
    </p>

    <h2>11. Limitation of liability</h2>
    <p>
      To the fullest extent permitted by law, we are not liable for indirect, incidental or consequential damages, loss of profits or data,
      or penalties arising from your use of the Service. Our total liability for any claim is limited to the amount you paid us, if any,
      in the three months before the claim.
    </p>

    <h2>12. Suspension and termination</h2>
    <p>We may suspend or terminate accounts that breach these Terms. You may stop using the Service and request deletion of your account at any time.</p>

    <h2>13. Changes to these Terms</h2>
    <p>We may update these Terms. Continued use of the Service after changes means you accept them.</p>

    <h2>14. Governing law</h2>
    <p>These Terms are governed by the laws of India. Courts in India shall have jurisdiction, subject to applicable law.</p>

    <h2>15. Contact</h2>
    <p>Questions about these Terms? Email <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.</p>
  </LegalLayout>
);

export default Terms;

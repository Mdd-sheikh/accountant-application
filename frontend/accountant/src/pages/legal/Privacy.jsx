import React from "react";
import LegalLayout from "./LegalLayout";
import { SITE } from "../../config/siteConfig";

const Privacy = () => (
  <LegalLayout
    eyebrow="Legal"
    title="Privacy Policy"
    lead={`How ${SITE.name} collects, uses and protects your information.`}
    path="/privacy-policy"
  >
    <p>
      This Privacy Policy explains what information {SITE.name} ("we", "us") collects when you visit
      {" "}{SITE.url.replace("https://", "")} or use our invoicing application, how we use it, and the choices you have.
      By using the site you agree to the practices described here.
    </p>

    <h2>1. Information we collect</h2>
    <h3>Information you give us</h3>
    <ul>
      <li><strong>Account details:</strong> your name, email address and password. Passwords are stored only as a salted hash and we cannot read them.</li>
      <li><strong>Business data you enter:</strong> company name, GSTIN, address, contact details, logo and signature images, customer records, item catalogues and invoices you create.</li>
      <li><strong>Messages:</strong> anything you send us when you contact support.</li>
    </ul>
    <h3>Information collected automatically</h3>
    <ul>
      <li>Technical data such as browser type, device type, pages viewed and approximate location derived from your IP address.</li>
      <li>A login token stored in your browser's local storage so you stay signed in. It is removed when you log out.</li>
    </ul>

    <h2>2. How we use information</h2>
    <ul>
      <li>To provide the service — creating invoices, generating PDFs and storing your records.</li>
      <li>To authenticate you and keep your account secure.</li>
      <li>To respond to support requests and send essential service messages.</li>
      <li>To maintain, analyse and improve the site and application.</li>
      <li>To show advertising on our public pages (see section 4).</li>
    </ul>

    <h2>3. Service providers who process data</h2>
    <p>We rely on trusted providers to run the service. They process data only to perform services for us:</p>
    <ul>
      <li>Cloud database hosting for application data.</li>
      <li>Cloud image storage for company logos and signature images.</li>
      <li>A GST data provider, to which a GSTIN you search for is sent to retrieve public taxpayer details.</li>
      <li>Application and website hosting providers.</li>
    </ul>
    <p>We do not sell your personal information.</p>

    <h2>4. Advertising and cookies</h2>
    <p>
      We may display advertisements on our public, informational pages through Google AdSense. Google and its partners
      use cookies and similar technologies to serve ads based on your visits to this and other websites, including through
      the DoubleClick cookie. Ads are not shown inside your logged-in workspace, and your invoicing data is never shared with advertisers.
    </p>
    <ul>
      <li>You can opt out of personalised advertising at <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>.</li>
      <li>You can learn how Google uses information from sites that use its services at <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">policies.google.com/technologies/partner-sites</a>.</li>
      <li>You can also manage or block cookies in your browser settings. Some features may not work if you block all cookies.</li>
    </ul>

    <h2>5. Data retention</h2>
    <p>
      We keep your account and business data while your account is active. You may ask us to delete your account and
      associated data at any time; we will do so unless we are required to keep certain records by law.
    </p>

    <h2>6. Security</h2>
    <p>
      We use industry-standard measures including encrypted connections (HTTPS), hashed passwords and access controls.
      No method of transmission or storage is completely secure, so we cannot guarantee absolute security.
    </p>

    <h2>7. Your rights</h2>
    <p>
      Subject to applicable law, including India's Digital Personal Data Protection Act, 2023, you may request access to,
      correction of, or deletion of your personal data, and may withdraw consent where processing is based on consent.
      Contact us using the details below.
    </p>

    <h2>8. Children's privacy</h2>
    <p>The service is intended for businesses and is not directed at children under 18. We do not knowingly collect their personal data.</p>

    <h2>9. Third-party links</h2>
    <p>Our pages may link to external sites. We are not responsible for their content or privacy practices.</p>

    <h2>10. Changes to this policy</h2>
    <p>We may update this policy from time to time. The "Last updated" date above shows when it last changed. Continued use means you accept the revised policy.</p>

    <h2>11. Contact us</h2>
    <p>Questions or requests about privacy? Email <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.</p>
  </LegalLayout>
);

export default Privacy;

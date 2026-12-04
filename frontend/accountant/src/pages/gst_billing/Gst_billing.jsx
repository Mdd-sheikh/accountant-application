import React, { useContext } from 'react'
import '../../landing-page/landingpage/LandingPage.css'
import '../../landing-page/shared/subpages.css'
import Landing_navbar from '../../landing-page/navbar/Landing_navbar'
import Footer from '../../landing-page/footer/Footer'
import PageHero from '../../landing-page/shared/PageHero'
import Reveal from '../../landing-page/shared/Reveal'
import { Context } from '../../context/Context'
import usePageMeta from '../../landing-page/shared/usePageMeta'

const features = [
  { icon: 'fa-file-invoice', title: 'GST tax invoices', desc: 'Create invoices with CGST, SGST and IGST worked out for you, plus automatic invoice numbering.' },
  { icon: 'fa-file-pdf', title: 'One-click PDF', desc: 'Download a print-ready A4 PDF carrying your logo, GSTIN, signature and amount in words.' },
  { icon: 'fa-magnifying-glass', title: 'GSTIN lookup', desc: 'Enter a GSTIN and fetch the taxpayer\'s registered details instead of typing them out.' },
  { icon: 'fa-users', title: 'Customer book', desc: 'Keep every customer\'s contact, address, GST number and bank details in one searchable place.' },
  { icon: 'fa-boxes-stacked', title: 'Item catalogue', desc: 'Save products and services with HSN code, GST rate, unit and price, then reuse them in seconds.' },
  { icon: 'fa-signature', title: 'Branding & signature', desc: 'Upload your company logo and a signature once — both appear on every invoice you issue.' },
];

const upcoming = [
  'Quotations', 'Proforma invoices', 'Delivery challans', 'Credit notes', 'Sales returns', 'Payment reminders',
];

const Gst_billing = () => {
  const { setShowLoginPopUp } = useContext(Context)
  usePageMeta({
    title: 'GST Billing Software Features: Invoices, GST Filing, Reminders | Bookwisely',
<<<<<<< HEAD
    description: 'GST tax invoices with CGST, SGST and IGST, PDF download, UPI payment QR, payment reminders, GST filing helper, team access and more. See every Bookwise feature.',
=======
    description: 'GST tax invoices with CGST, SGST and IGST, PDF download, UPI payment QR, payment reminders, GST filing helper, team access and more. See every Bookwisely feature.',
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6
    path: '/gst_billing',
  })

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp">
        <PageHero
          eyebrow="Features"
          title="Powerful features for smarter GST billing"
          lead="Everything you need to create compliant invoices, manage customers and keep your paperwork professional — without the spreadsheet."
        >
          <div className="lp-hero-actions" style={{ marginTop: 32 }}>
            <button className="lp-btn lp-btn-primary lp-btn-lg" onClick={() => setShowLoginPopUp(true)}>
              Start for Free <i className="fa-solid fa-arrow-right" />
            </button>
            <a href="#showcase" className="lp-btn lp-btn-ghost lp-btn-lg">See an invoice</a>
          </div>
        </PageHero>

        {/* FEATURE GRID */}
        <section className="lp-section">
          <div className="lp-container">
            <Reveal className="lp-section-head">
              <span className="lp-eyebrow">What you get</span>
              <h2>Built for how Indian businesses bill</h2>
              <p>Six essentials, done properly.</p>
            </Reveal>
            <div className="lp-grid-3">
              {features.map((f, i) => (
                <Reveal key={f.title} delay={(i % 3) * 0.1}>
                  <div className="lp-card">
                    <div className="lp-icon-box"><i className={`fa-solid ${f.icon}`} /></div>
                    <h3>{f.title}</h3>
                    <p>{f.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* SHOWCASE */}
        <section id="showcase" className="lp-section lp-section-alt">
          <div className="lp-container lp-split">
            <Reveal x={-30} y={0}>
              <span className="lp-eyebrow">GST ready</span>
              <h2>Accurate to the last rupee</h2>
              <p>Taxable value, tax and the final amount are calculated as you add items, so what you see is exactly what lands on the PDF.</p>
              <ul className="lp-checks">
                <li><i className="fa-solid fa-check" />Per-item GST rate and HSN code</li>
                <li><i className="fa-solid fa-check" />Discounts applied before tax</li>
                <li><i className="fa-solid fa-check" />Place of supply and GSTIN of both parties</li>
                <li><i className="fa-solid fa-check" />Amount in words in the Indian numbering system</li>
              </ul>
            </Reveal>

            <Reveal x={30} y={0} delay={0.1}>
              <div className="lp-invoice">
                <div className="lp-invoice-head">
                  <div><strong>Tax Invoice</strong><small>INV/2026/0001</small></div>
                  <span className="lp-tag lp-tag-live">GST</span>
                </div>
                <table>
                  <thead><tr><th>Item</th><th>Qty</th><th>GST</th><th>Amount</th></tr></thead>
                  <tbody>
                    <tr><td>Website design</td><td>1</td><td>18%</td><td>₹59,000</td></tr>
                    <tr><td>Hosting (annual)</td><td>2</td><td>18%</td><td>₹11,800</td></tr>
                    <tr><td>Support pack</td><td>1</td><td>12%</td><td>₹5,600</td></tr>
                  </tbody>
                </table>
                <div className="lp-invoice-total">
                  <div><span>Taxable value</span><span>₹65,000</span></div>
                  <div><span>CGST + SGST</span><span>₹11,400</span></div>
                  <div className="grand"><span>Total</span><span>₹76,400</span></div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ROADMAP */}
        <section className="lp-section">
          <div className="lp-container">
            <Reveal className="lp-section-head">
              <span className="lp-eyebrow">Coming soon</span>
              <h2>More documents on the way</h2>
              <p>We are expanding Bookwisely to cover the rest of your sales paperwork.</p>
            </Reveal>
            <Reveal>
              <div className="lp-filter">
                {upcoming.map((u) => (
                  <span key={u} className="lp-tag lp-tag-soon" style={{ padding: '10px 18px', fontSize: 13 }}>{u}</span>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

      </main>
      <Footer />
    </>
  )
}

export default Gst_billing;

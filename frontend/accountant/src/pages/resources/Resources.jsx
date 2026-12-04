import React, { useContext, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import '../../landing-page/landingpage/LandingPage.css'
import '../../landing-page/shared/subpages.css'
import Landing_navbar from '../../landing-page/navbar/Landing_navbar'
import Footer from '../../landing-page/footer/Footer'
import PageHero from '../../landing-page/shared/PageHero'
import Reveal from '../../landing-page/shared/Reveal'
import { Context } from '../../context/Context'
import usePageMeta from '../../landing-page/shared/usePageMeta'
import { SITE } from '../../config/siteConfig'

// Nodes that orbit the Bookwisely logo in the hero visual.
const orbit = [
  { icon: 'fa-solid fa-file-pdf', color: '#485EB0' },
  { icon: 'fa-brands fa-stripe-s', color: '#485EB0' },
  { icon: 'fa-brands fa-whatsapp', color: '#485EB0' },
  { icon: 'fa-solid fa-magnifying-glass-chart', color: '#485EB0' },
  { icon: 'fa-brands fa-google', color: '#485EB0' },
  { icon: 'fa-solid fa-cloud', color: '#485EB0' },
];

const integrations = [
  { name: 'GST Portal Lookup', cat: 'Compliance', icon: 'fa-solid fa-magnifying-glass-chart', color: '#485EB0', live: true, desc: 'Fetch registered taxpayer details from a GSTIN while adding customers.' },
  { name: 'PDF Export', cat: 'Documents', icon: 'fa-solid fa-file-pdf', color: '#485EB0', live: true, desc: 'Download print-ready A4 invoices with your logo and signature.' },
  { name: 'Cloud Storage', cat: 'Documents', icon: 'fa-solid fa-cloud', color: '#485EB0', live: true, desc: 'Company logos and signatures are stored securely in the cloud.' },
  { name: 'Razorpay', cat: 'Payments', icon: 'fa-solid fa-indian-rupee-sign', color: '#485EB0', live: false, desc: 'Collect UPI, card and net-banking payments against invoices.' },
  { name: 'Stripe', cat: 'Payments', icon: 'fa-brands fa-stripe-s', color: '#485EB0', live: false, desc: 'Accept international card payments with a link on every invoice.' },
  { name: 'WhatsApp', cat: 'Messaging', icon: 'fa-brands fa-whatsapp', color: '#485EB0', live: false, desc: 'Share invoices and payment reminders straight to your customers.' },
  { name: 'Google Sheets', cat: 'Productivity', icon: 'fa-brands fa-google', color: '#485EB0', live: false, desc: 'Export invoices and customer lists to a spreadsheet automatically.' },
  { name: 'Tally', cat: 'Accounting', icon: 'fa-solid fa-book', color: '#485EB0', live: false, desc: 'Sync vouchers with Tally so your accountant never re-keys data.' },
];

const tabs = ['All', 'Live', 'Coming soon'];

const Resources = () => {
  const { setShowLoginPopUp } = useContext(Context)
  usePageMeta({
    title: 'Bookwisely Integrations and Resources for GST Billing',
<<<<<<< HEAD
    description: 'See how Bookwise works with WhatsApp, UPI, email and the tools you already use, plus resources to help you run GST billing for your business.',
=======
    description: 'See how Bookwisely works with WhatsApp, UPI, email and the tools you already use, plus resources to help you run GST billing for your business.',
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6
    path: '/resources',
  })
  const [tab, setTab] = useState('All')

  const shown = integrations.filter((i) =>
    tab === 'All' ? true : tab === 'Live' ? i.live : !i.live
  )

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp">
        <PageHero
          eyebrow="Integrations"
          title="Plays well with your stack"
          lead="Connect Bookwisely to the tools you already rely on — GST lookup and PDF export today, payments and messaging next."
        >
          <div className="lp-orbit-wrap" style={{ marginTop: 48 }}>
            <div className="lp-orbit">
              <div className="lp-orbit-ring" />
              <div className="lp-orbit-ring r2" />
              <div className="lp-orbit-spin">
                {orbit.map((n, i) => (
                  <div
                    className="lp-orbit-node"
                    key={i}
                    style={{ '--a': `${i * 60}deg`, '--c': n.color }}
                  >
                    <span><i className={n.icon} /></span>
                  </div>
                ))}
              </div>
              <div className="lp-orbit-center">BW</div>
            </div>
          </div>
        </PageHero>

        <section id="integrations" className="lp-section">
          <div className="lp-container">
            <Reveal className="lp-section-head">
              <span className="lp-eyebrow">Directory</span>
              <h2>What connects today — and what's next</h2>
              <p>We only mark an integration as live once it works end to end.</p>
            </Reveal>

            <div className="lp-filter">
              {tabs.map((t) => (
                <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>
              ))}
            </div>

            <motion.div layout className="lp-integ-grid">
              <AnimatePresence mode="popLayout">
                {shown.map((i) => (
                  <motion.div
                    layout
                    key={i.name}
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="lp-card lp-integ">
                      <div className="lp-integ-top">
                        <div className="lp-icon-box" style={{ color: i.color }}>
                          <i className={i.icon} />
                        </div>
                        <span className={`lp-tag ${i.live ? 'lp-tag-live' : 'lp-tag-soon'}`}>
                          {i.live ? 'Live' : 'Soon'}
                        </span>
                      </div>
                      <h3>{i.name}</h3>
                      <small style={{ color: 'rgba(72,94,176,0.82)', fontWeight: 600 }}>{i.cat}</small>
                      <p>{i.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>

            <Reveal className="lp-center">
              <a href={`mailto:${SITE.contactEmail}?subject=Integration%20request`} className="lp-btn lp-btn-outline lp-btn-lg">
                <i className="fa-solid fa-plug" /> Request an integration
              </a>
            </Reveal>
          </div>
        </section>

      </main>
      <Footer />
    </>
  )
}

export default Resources;

import React, { useContext } from 'react'
import '../../landing-page/landingpage/LandingPage.css'
import '../../landing-page/shared/subpages.css'
import Landing_navbar from '../../landing-page/navbar/Landing_navbar'
import Footer from '../../landing-page/footer/Footer'
import Cta from '../../landing-page/cta/Cta'
import PageHero from '../../landing-page/shared/PageHero'
import Reveal from '../../landing-page/shared/Reveal'
import usePageMeta from '../../landing-page/shared/usePageMeta'
import { SITE } from '../../config/siteConfig'
import { Context } from '../../context/Context'

const values = [
  { icon: 'fa-indian-rupee-sign', title: 'Built for Indian businesses', desc: 'GST-first from day one — CGST, SGST, IGST, HSN codes and amounts in words.' },
  { icon: 'fa-wand-magic-sparkles', title: 'Simple yet powerful', desc: 'Easy for beginners, robust enough for the people who live in invoices all day.' },
  { icon: 'fa-cloud', title: 'Cloud-first', desc: 'Secure access from any device, any time. Nothing to install or back up.' },
];

const About = () => {
  const { setShowLoginPopUp } = useContext(Context)
  usePageMeta({ title: `About ${SITE.name} | Free GST Invoicing for India`, description: 'Bookwise is a GST invoicing tool built for Indian businesses and freelancers. Learn about our mission, vision and what makes us different.', path: '/about' })

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp">
        <PageHero
          eyebrow="About us"
          title="Where simplicity meets smart finance"
          lead="At Bookwise we believe accounting should be simple, smart and stress-free — from GST billing to financial tracking, in one platform."
        >
        </PageHero>

        {/* WHAT MAKES US DIFFERENT */}
        <section className="lp-section lp-section-alt">
          <div className="lp-container">
            <Reveal className="lp-section-head">
              <span className="lp-eyebrow">Why Bookwise</span>
              <h2>What makes us different</h2>
            </Reveal>
            <div className="lp-grid-3">
              {values.map((v, i) => (
                <Reveal key={v.title} delay={i * 0.1}>
                  <div className="lp-card">
                    <div className="lp-icon-box"><i className={`fa-solid ${v.icon}`} /></div>
                    <h3>{v.title}</h3>
                    <p>{v.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* MISSION & VISION */}
        <section className="lp-section">
          <div className="lp-container">
            <Reveal className="lp-section-head">
              <span className="lp-eyebrow">Our story</span>
              <h2>Grow faster with Bookwise</h2>
            </Reveal>
            <div className="lp-mission">
              <Reveal>
                <div className="lp-card">
                  <div className="lp-icon-box"><i className="fa-solid fa-bullseye" /></div>
                  <h3>Our mission</h3>
                  <p>To empower businesses with seamless financial tools that save time, reduce errors and provide real-time insights.</p>
                </div>
              </Reveal>
              <Reveal delay={0.12}>
                <div className="lp-card">
                  <div className="lp-icon-box"><i className="fa-solid fa-eye" /></div>
                  <h3>Our vision</h3>
                  <p>To become the most trusted accounting partner in India, turning financial management into a competitive advantage.</p>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        <Cta />
      </main>
      <Footer />
    </>
  )
}

export default About;

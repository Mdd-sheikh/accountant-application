import React, { useContext } from 'react'
import '../../landing-page/landingpage/LandingPage.css'
import '../../landing-page/shared/subpages.css'
import Landing_navbar from '../../landing-page/navbar/Landing_navbar'
import Footer from '../../landing-page/footer/Footer'
import Faq from '../../landing-page/faq/Faq'
import PageHero from '../../landing-page/shared/PageHero'
import Reveal from '../../landing-page/shared/Reveal'
import { Context } from '../../context/Context'
import usePageMeta from '../../landing-page/shared/usePageMeta'

const steps = [
  { n: '01', icon: 'fa-user-plus', title: 'Create your account', desc: 'Sign up in 30 seconds. Your workspace is ready immediately — no setup call, no credit card.' },
  { n: '02', icon: 'fa-building', title: 'Add your business', desc: 'Enter your company name, GSTIN and address, then upload your logo and signature.' },
  { n: '03', icon: 'fa-address-book', title: 'Add customers & items', desc: 'Save customers and the products or services you sell, with HSN codes and GST rates.' },
  { n: '04', icon: 'fa-file-circle-check', title: 'Generate your invoice', desc: 'Pick a customer, add items, and download a professional GST invoice as a PDF.' },
];

const Accounting = () => {
  const { setShowLoginPopUp } = useContext(Context)
  usePageMeta({
    title: 'How to Create a GST Invoice Online in 4 Easy Steps | Bookwisely',
<<<<<<< HEAD
    description: 'Set up your business, add customers and items, and create a professional GST invoice with PDF download in minutes. See how Bookwise works, step by step.',
=======
    description: 'Set up your business, add customers and items, and create a professional GST invoice with PDF download in minutes. See how Bookwisely works, step by step.',
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6
    path: '/accounting',
  })

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp">
        <PageHero
          eyebrow="How it works"
          title="Up and running in minutes"
          lead="Four simple steps from sign-up to your first GST invoice. Set things up once and every invoice after that takes seconds."
        >
          <div className="lp-hero-actions" style={{ marginTop: 32 }}>
            <button className="lp-btn lp-btn-primary lp-btn-lg" onClick={() => setShowLoginPopUp(true)}>
              Create free account <i className="fa-solid fa-arrow-right" />
            </button>
          </div>
        </PageHero>

        <section id="how-it-works" className="lp-section">
          <div className="lp-container">
            <div className="lp-timeline">
              {steps.map((s, i) => (
                <div className="lp-tl-item" key={s.n}>
                  <Reveal className="lp-tl-card" x={i % 2 === 0 ? -30 : 30} y={0}>
                    <div className="lp-icon-box"><i className={`fa-solid ${s.icon}`} /></div>
                    <h3>{s.title}</h3>
                    <p>{s.desc}</p>
                  </Reveal>
                  <div className="lp-tl-dot">{s.n}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <Faq />
      </main>
      <Footer />
    </>
  )
}

export default Accounting;

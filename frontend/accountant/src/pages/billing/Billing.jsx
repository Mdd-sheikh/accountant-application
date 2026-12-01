import React, { useContext } from 'react'
import { motion } from 'framer-motion'
import '../../landing-page/landingpage/LandingPage.css'
import '../../landing-page/shared/subpages.css'
import Landing_navbar from '../../landing-page/navbar/Landing_navbar'
import Footer from '../../landing-page/footer/Footer'
import PageHero from '../../landing-page/shared/PageHero'
import Reveal from '../../landing-page/shared/Reveal'
import { Context } from '../../context/Context'

const plans = [
  {
    name: 'Starter',
    price: 0,
    desc: 'For freelancers just getting started with GST billing.',
    features: ['GST tax invoices', 'PDF download', 'Customer & item book', 'Company logo & signature'],
    cta: 'Get Started Free',
    featured: false,
  },
  {
    name: 'Standard',
    price: 5,
    desc: 'For small businesses that bill every week.',
    features: ['Everything in Starter', 'Unlimited invoices', 'GSTIN lookup', 'Multiple signatures', 'Email support'],
    cta: 'Choose Standard',
    featured: true,
  },
  {
    name: 'Premium',
    price: 10,
    desc: 'For growing teams that want the full toolkit.',
    features: ['Everything in Standard', 'Priority support', 'Early access to new documents', 'Reports & insights', 'Multi-user access'],
    cta: 'Go Premium',
    featured: false,
  },
];

const Billing = () => {
  const { setShowLoginPopUp } = useContext(Context)

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp">
        <PageHero
          eyebrow="Pricing"
          title="Transparent. Simple. Fair."
          lead="Start free, upgrade when you're ready. Premium is just ₹10 a month — no hidden fees, no lock-in."
        />

        <section id="pricing" className="lp-section" style={{ paddingTop: 24 }}>
          <div className="lp-container">
            <div className="lp-pricing">
              {plans.map((p, i) => (
                <Reveal key={p.name} delay={i * 0.12}>
                  <div className={`lp-plan ${p.featured ? 'featured' : ''}`} style={{ height: '100%' }}>
                    {p.featured && <div className="lp-plan-badge"><i className="fa-solid fa-star" /> Most Popular</div>}
                    <div className="lp-plan-name">{p.name}</div>
                    <p className="lp-plan-desc">{p.desc}</p>
                    <div className="lp-plan-price">
                      <sup>₹</sup>{p.price}
                    </div>
                    <div className="lp-plan-period">{p.price === 0 ? 'free forever' : 'per month'}</div>
                    <hr />
                    <ul>
                      {p.features.map((f) => (
                        <li key={f}><i className="fa-solid fa-check" />{f}</li>
                      ))}
                    </ul>
                    <motion.button
                      className={`lp-btn lp-btn-lg ${p.featured ? 'lp-btn-white' : 'lp-btn-outline'}`}
                      onClick={() => setShowLoginPopUp(true)}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      {p.cta}
                    </motion.button>
                  </div>
                </Reveal>
              ))}
            </div>

            <p className="lp-pricing-note">
              <i className="fa-solid fa-shield-halved" />
              Prices are in Indian rupees and inclusive of all features listed. Cancel any time.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default Billing;

import React, { useContext } from 'react'
import { motion } from 'framer-motion'
import '../../landing-page/landingpage/LandingPage.css'
import '../../landing-page/shared/subpages.css'
import Landing_navbar from '../../landing-page/navbar/Landing_navbar'
import Footer from '../../landing-page/footer/Footer'
import PageHero from '../../landing-page/shared/PageHero'
import Reveal from '../../landing-page/shared/Reveal'
import { Context } from '../../context/Context'
import usePageMeta from '../../landing-page/shared/usePageMeta'
import CurrencySwitch from '../../components/CurrencySwitch'
import { currencySymbol } from '../../utils/format'
import { FALLBACK_PLANS, planFeatures } from '../../utils/planBus'

const PLAN_CARDS = [
  { key: 'free', desc: 'Try everything with your first 10 invoices.', cta: 'Get Started Free', featured: false },
  { key: 'standard', desc: 'For small businesses that bill every week and file GST.', cta: 'Choose Standard', featured: true },
  { key: 'premium', desc: 'For growing teams: every smart tool, no limits.', cta: 'Go Premium', featured: false },
];

const buildPlans = (source) => PLAN_CARDS.map((c) => {
  const p = source.find((x) => x.key === c.key) || FALLBACK_PLANS.find((x) => x.key === c.key);
  return { ...c, name: p.name, price: p.price.monthly, yearly: p.price.yearly, features: planFeatures(p) };
});

const Billing = () => {
  const { setShowLoginPopUp, plans: livePlans, rawPlans, currency } = useContext(Context)
  const sym = currencySymbol(currency)
  const plans = buildPlans(livePlans?.length ? livePlans : FALLBACK_PLANS)
  const inrPlans = buildPlans(rawPlans?.length ? rawPlans : FALLBACK_PLANS)       // page title and description always quote rupees
  usePageMeta({
    title: `Bookwisely Pricing: GST Billing Software From ₹${inrPlans[1].price}/Month`,
    description: `Free plan to start, Standard at ₹${inrPlans[1].price} a month and Premium at ₹${inrPlans[2].price} a month. GST invoices, WhatsApp sharing, UPI QR and more. No hidden fees.`,
    path: '/billing',
  })

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp">
        <PageHero
          eyebrow="Pricing"
          title="Transparent. Simple. Fair."
          lead={`Start free, upgrade when you're ready. Standard is ${sym}${plans[1].price} a month and Premium ${sym}${plans[2].price} a month, or pay yearly for ${sym}${plans[1].yearly} and ${sym}${plans[2].yearly}. No hidden fees, no lock-in.`}
        />

        <section id="pricing" className="lp-section" style={{ paddingTop: 24 }}>
          <div className="lp-container">
            <CurrencySwitch />
            <div className="lp-pricing">
              {plans.map((p, i) => (
                <Reveal key={p.name} delay={i * 0.12}>
                  <div className={`lp-plan ${p.featured ? 'featured' : ''}`} style={{ height: '100%' }}>
                    {p.featured && <div className="lp-plan-badge"><i className="fa-solid fa-star" /> Most Popular</div>}
                    <div className="lp-plan-name">{p.name}</div>
                    <p className="lp-plan-desc">{p.desc}</p>
                    <div className="lp-plan-price">
                      <sup>{sym}</sup>{p.price}
                    </div>
                    <div className="lp-plan-period">{p.price === 0 ? 'free forever' : 'per month'}</div>
                    {p.yearly > 0 && <div className="lp-plan-yearly">or {sym}{p.yearly} per year</div>}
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
              {currency === 'USD' ? 'Prices are in US dollars, for customers outside India. Pay securely by international credit or debit card.' : 'Prices are in Indian rupees. Choose monthly or yearly billing at checkout, and pay securely with UPI, cards or net banking.'}
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default Billing;

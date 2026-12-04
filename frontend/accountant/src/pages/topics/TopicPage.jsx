import React, { useContext, useEffect } from "react";
import { Link } from "react-router-dom";
import "../../landing-page/landingpage/LandingPage.css";
import "../../landing-page/shared/subpages.css";
import "./topic.css";
import Landing_navbar from "../../landing-page/navbar/Landing_navbar";
import Footer from "../../landing-page/footer/Footer";
import PageHero from "../../landing-page/shared/PageHero";
import AtAGlance from "../../components/AtAGlance";
import usePageMeta from "../../landing-page/shared/usePageMeta";
import { Context } from "../../context/Context";
import { SITE } from "../../config/siteConfig";
import { FALLBACK_PLANS } from "../../utils/planBus";

/** Adds a JSON-LD block to the page head while this page is open. */
const useJsonLd = (id, data) => {
  useEffect(() => {
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = id;
    el.text = JSON.stringify(data);
    document.head.appendChild(el);
    return () => el.remove();
  }, [id, JSON.stringify(data)]); // eslint-disable-line react-hooks/exhaustive-deps
};

/**
 * The site-wide FAQ block in index.html describes the home page. While a landing page with its own questions is open,
 * switch it off so the page carries one FAQ, not two.
 */
const useOnlyOwnFaq = () => {
  useEffect(() => {
    const off = [...document.querySelectorAll('script[type="application/ld+json"]')].filter((s) => s.id !== "topic-faq" && s.id !== "topic-breadcrumb" && s.text.includes('"FAQPage"'));
    off.forEach((s) => { s.type = "application/x-ld-off"; });
    return () => off.forEach((s) => { s.type = "application/ld+json"; });
  }, []);
};

/** One search landing page: headline, explanation, steps, questions and answers, links onward. */
const TopicPage = ({ topic }) => {
  const { setShowLoginPopUp, rawPlans } = useContext(Context);

  // prices in the text always come from the live plans, quoted in rupees (the pages are for the Indian market)
  const plans = rawPlans?.length ? rawPlans : FALLBACK_PLANS;
  const price = (key) => `₹${(plans.find((p) => p.key === key) || FALLBACK_PLANS.find((p) => p.key === key)).price.monthly}`;
  const fill = (s) => String(s).replace(/\{std\}/g, price("standard")).replace(/\{prem\}/g, price("premium"));

  useOnlyOwnFaq();
  usePageMeta({ title: topic.metaTitle, description: fill(topic.metaDescription), path: topic.path });

  useJsonLd("topic-faq", {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: topic.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: fill(f.a) } })),
  });
  useJsonLd("topic-breadcrumb", {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE.url}/` },
      { "@type": "ListItem", position: 2, name: topic.eyebrow, item: `${SITE.url}${topic.path}` },
    ],
  });

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp">
        <PageHero eyebrow={topic.eyebrow} title={topic.h1} lead={fill(topic.lead)}>
          <div className="tp-cta">
            <button type="button" className="lp-btn lp-btn-primary lp-btn-lg" onClick={() => setShowLoginPopUp(true)}>{topic.ctaLabel || "Start for free"}</button>
            <Link to="/billing" className="lp-btn lp-btn-ghost lp-btn-lg">See pricing</Link>
          </div>
        </PageHero>

        {topic.glance && <AtAGlance />}

        {topic.sections.map((s, i) => (
          <section key={s.title} className={`lp-section ${i % 2 ? "lp-section-alt" : ""}`}>
            <div className="lp-container tp-prose">
              <h2>{s.title}</h2>
              {s.paragraphs?.map((p) => <p key={p}>{fill(p)}</p>)}
              {s.bullets && <ul>{s.bullets.map((b) => <li key={b}>{fill(b)}</li>)}</ul>}
            </div>
          </section>
        ))}

        <section className="lp-section lp-section-alt">
          <div className="lp-container tp-prose">
            <h2>How to get started</h2>
            <ol className="tp-steps">{topic.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </div>
        </section>

        <section className="lp-section">
          <div className="lp-container tp-prose">
            <h2>Frequently asked questions</h2>
            {topic.faq.map((f) => (
              <details key={f.q} className="tp-faq">
                <summary>{f.q}</summary>
                <p>{fill(f.a)}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="lp-section lp-section-alt">
          <div className="lp-container tp-prose">
            <h2>Keep reading</h2>
            <ul className="tp-links">{topic.links.map((l) => <li key={l.to}><Link to={l.to}>{l.label}</Link></li>)}</ul>
            <p className="tp-final">
              <button type="button" className="lp-btn lp-btn-primary lp-btn-lg" onClick={() => setShowLoginPopUp(true)}>Create your free account</button>
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default TopicPage;

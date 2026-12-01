import React, { useContext } from "react";
import { Link } from "react-router-dom";
import "../../landing-page/landingpage/LandingPage.css";
import "../../landing-page/shared/subpages.css";
import Landing_navbar from "../../landing-page/navbar/Landing_navbar";
import Footer from "../../landing-page/footer/Footer";
import Cta from "../../landing-page/cta/Cta";
import PageHero from "../../landing-page/shared/PageHero";
import Reveal from "../../landing-page/shared/Reveal";
import usePageMeta from "../../landing-page/shared/usePageMeta";
import { Context } from "../../context/Context";
import { guides } from "../../content/guides";
import { SITE } from "../../config/siteConfig";

const Guides = () => {
  const { setShowLoginPopUp } = useContext(Context);
  usePageMeta({
    title: `GST Guides for Indian Businesses | ${SITE.name}`,
    description:
      "Practical, plain-English guides on GST invoicing in India: mandatory invoice fields, CGST vs SGST vs IGST, HSN codes and invoice numbering.",
    path: "/guides",
  });

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp">
        <PageHero
          eyebrow="Guides"
          title="GST invoicing, explained simply"
          lead="Practical guides for Indian business owners and freelancers — written to help you bill correctly and stay compliant."
        />

        <section className="lp-section" style={{ paddingTop: 24 }}>
          <div className="lp-container">
            <div className="lp-grid-3">
              {guides.map((g, i) => (
                <Reveal key={g.slug} delay={(i % 3) * 0.1}>
                  <Link to={`/guides/${g.slug}`} className="lp-card lp-guide-card">
                    <span className="lp-tag lp-tag-live">{g.category}</span>
                    <h3>{g.title}</h3>
                    <p>{g.description}</p>
                    <span className="lp-guide-meta">
                      {g.readTime} <i className="fa-solid fa-arrow-right" />
                    </span>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
        <Cta />
      </main>
      <Footer />
    </>
  );
};

export default Guides;

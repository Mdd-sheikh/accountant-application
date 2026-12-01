import React, { useContext } from "react";
import "../../landing-page/landingpage/LandingPage.css";
import "../../landing-page/shared/subpages.css";
import Landing_navbar from "../../landing-page/navbar/Landing_navbar";
import Footer from "../../landing-page/footer/Footer";
import PageHero from "../../landing-page/shared/PageHero";
import usePageMeta from "../../landing-page/shared/usePageMeta";
import { Context } from "../../context/Context";
import { SITE } from "../../config/siteConfig";

/** Shared shell for the Privacy, Terms and Contact pages. */
const LegalLayout = ({ eyebrow, title, lead, path, description, updated = true, children }) => {
  const { setShowLoginPopUp } = useContext(Context);
  usePageMeta({ title: `${title} | ${SITE.name}`, description: description || lead, path });

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp">
        <PageHero eyebrow={eyebrow} title={title} lead={lead} />
        <section className="lp-section" style={{ paddingTop: 24 }}>
          <div className="lp-container">
            <article className="lp-prose">
              {updated && <p className="lp-prose-meta">Last updated: {SITE.lastUpdated}</p>}
              {children}
            </article>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default LegalLayout;

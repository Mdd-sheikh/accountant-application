import React, { useContext } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import "../../landing-page/landingpage/LandingPage.css";
import "../../landing-page/shared/subpages.css";
import Landing_navbar from "../../landing-page/navbar/Landing_navbar";
import Footer from "../../landing-page/footer/Footer";
import Cta from "../../landing-page/cta/Cta";
import usePageMeta from "../../landing-page/shared/usePageMeta";
import { Context } from "../../context/Context";
import { getGuide, guides } from "../../content/guides";
import { SITE } from "../../config/siteConfig";

const GuideArticle = () => {
  const { slug } = useParams();
  const { setShowLoginPopUp } = useContext(Context);
  const guide = getGuide(slug);

  usePageMeta({
    title: guide ? `${guide.title} | ${SITE.name}` : SITE.name,
    description: guide?.description,
    path: `/guides/${slug}`,
  });

  if (!guide) return <Navigate to="/guides" replace />;

  const more = guides.filter((g) => g.slug !== guide.slug).slice(0, 3);

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp">
        <section className="lp-page-hero lp-article-hero">
          <div className="lp-hero-grid" aria-hidden="true" />
          <div className="lp-container">
            <Link to="/guides" className="lp-back"><i className="fa-solid fa-arrow-left" /> All guides</Link>
            <span className="lp-eyebrow">{guide.category}</span>
            <h1>{guide.title}</h1>
            <p className="lp-lead">
              {new Date(guide.date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
              {" · "}{guide.readTime}
            </p>
          </div>
        </section>

        <section className="lp-section" style={{ paddingTop: 24 }}>
          <div className="lp-container">
            <article className="lp-prose">
              {guide.body.map((b, i) => {
                if (b.h) return <h2 key={i}>{b.h}</h2>;
                if (b.ul) return <ul key={i}>{b.ul.map((li) => <li key={li}>{li}</li>)}</ul>;
                return <p key={i}>{b.p}</p>;
              })}
            </article>
          </div>
        </section>

        <section className="lp-section lp-section-alt">
          <div className="lp-container">
            <div className="lp-section-head"><h2>Keep reading</h2></div>
            <div className="lp-grid-3">
              {more.map((g) => (
                <Link key={g.slug} to={`/guides/${g.slug}`} className="lp-card lp-guide-card">
                  <span className="lp-tag lp-tag-live">{g.category}</span>
                  <h3>{g.title}</h3>
                  <span className="lp-guide-meta">{g.readTime} <i className="fa-solid fa-arrow-right" /></span>
                </Link>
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

export default GuideArticle;

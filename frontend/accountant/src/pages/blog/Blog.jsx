import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import "../../landing-page/landingpage/LandingPage.css";
import "../../landing-page/shared/subpages.css";
import "./Blog.css";
import Landing_navbar from "../../landing-page/navbar/Landing_navbar";
import Footer from "../../landing-page/footer/Footer";
import PageHero from "../../landing-page/shared/PageHero";
import usePageMeta from "../../landing-page/shared/usePageMeta";
import { Context } from "../../context/Context";
import { SITE } from "../../config/siteConfig";
import { LangSwitch, TEXT, useBlogLang } from "./blogLang";

const Blog = () => {
  const { API_URL, setShowLoginPopUp } = useContext(Context);
  const [lang] = useBlogLang();
  const t = TEXT[lang];
  const when = (d) => new Date(d).toLocaleDateString(t.dateLocale, { day: "numeric", month: "long", year: "numeric" });
  const [tag, setTag] = useState("");
  const [page, setPage] = useState(1);
  const [posts, setPosts] = useState([]);
  const [tags, setTags] = useState([]);
  const [pages, setPages] = useState(1);
  const [state, setState] = useState("loading");       // loading | ready | error

  usePageMeta({
    title: `Blog: GST, invoicing and getting paid | ${SITE.name}`,
    description: "Practical articles on GST invoicing, getting paid faster and running a small business in India.",
    path: "/blog",
  });

  useEffect(() => { setPage(1); }, [tag, lang]);

  useEffect(() => {
    let alive = true;
    setState((s) => (page === 1 ? "loading" : s));
    axios.get(`${API_URL}/public/blog`, { params: { page, tag: tag || undefined, lang: lang === "hi" ? "hi" : undefined } })
      .then(({ data }) => {
        if (!alive) return;
        setPosts((prev) => (page === 1 ? data.posts : [...prev, ...data.posts]));
        setTags(data.tags || []); setPages(data.pages || 1); setState("ready");
      })
      .catch(() => alive && setState("error"));
    return () => { alive = false; };
  }, [API_URL, page, tag, lang]);

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp" lang={lang}>
        <PageHero eyebrow={t.eyebrow} title={t.title} lead={t.lead} />

        <section className="lp-section" style={{ paddingTop: 24 }}>
          <div className="lp-container">
            <div className="bl-lang-bar"><LangSwitch /></div>

            {tags.length > 0 && (
              <div className="bl-tags" role="group" aria-label={t.filter}>
                <button type="button" className={!tag ? "on" : ""} onClick={() => setTag("")}>{t.all}</button>
                {tags.map((x) => <button type="button" key={x} className={tag === x ? "on" : ""} onClick={() => setTag(x)}>{x}</button>)}
              </div>
            )}

            {state === "loading" && <div className="lp-grid-3">{[0, 1, 2].map((i) => <div key={i} className="bl-skel" />)}</div>}
            {state === "error" && <p className="bl-note">{t.listError}</p>}
            {state === "ready" && posts.length === 0 && <p className="bl-note">{tag ? t.noTag : t.empty}</p>}

            {posts.length > 0 && (
              <div className="lp-grid-3">
                {posts.map((p) => (
                  <Link key={p.slug} to={`/blog/${p.slug}`} className="lp-card bl-card">
                    {p.coverImage ? <img className="bl-cover" src={p.coverImage} alt="" loading="lazy" /> : <div className="bl-cover bl-cover-empty" aria-hidden="true"><i className="fa-solid fa-pen-nib" /></div>}
                    <div className="bl-body">
                      {p.tags?.[0] && <span className="lp-tag lp-tag-live">{p.tagsLocal?.[0] || p.tags[0]}</span>}
                      <h3>{p.title}</h3>
                      {p.excerpt && <p>{p.excerpt}</p>}
                      <span className="lp-guide-meta">{when(p.publishedAt)} · {t.minRead(p.readMinutes)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {page < pages && (
              <div style={{ textAlign: "center", marginTop: 32 }}>
                <button type="button" className="lp-btn lp-btn-outline" onClick={() => setPage((n) => n + 1)}>{t.loadMore}</button>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default Blog;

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

const when = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

const Blog = () => {
  const { API_URL, setShowLoginPopUp } = useContext(Context);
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

  useEffect(() => { setPage(1); }, [tag]);

  useEffect(() => {
    let alive = true;
    setState((s) => (page === 1 ? "loading" : s));
    axios.get(`${API_URL}/public/blog`, { params: { page, tag: tag || undefined } })
      .then(({ data }) => {
        if (!alive) return;
        setPosts((prev) => (page === 1 ? data.posts : [...prev, ...data.posts]));
        setTags(data.tags || []); setPages(data.pages || 1); setState("ready");
      })
      .catch(() => alive && setState("error"));
    return () => { alive = false; };
  }, [API_URL, page, tag]);

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp">
        <PageHero eyebrow="Blog" title="GST, invoicing and getting paid" lead="Short, practical articles for Indian business owners and freelancers." />

        <section className="lp-section" style={{ paddingTop: 24 }}>
          <div className="lp-container">
            {tags.length > 0 && (
              <div className="bl-tags" role="group" aria-label="Filter by topic">
                <button type="button" className={!tag ? "on" : ""} onClick={() => setTag("")}>All</button>
                {tags.map((t) => <button type="button" key={t} className={tag === t ? "on" : ""} onClick={() => setTag(t)}>{t}</button>)}
              </div>
            )}

            {state === "loading" && <div className="lp-grid-3">{[0, 1, 2].map((i) => <div key={i} className="bl-skel" />)}</div>}
            {state === "error" && <p className="bl-note">We couldn't load the articles right now. Please try again in a moment.</p>}
            {state === "ready" && posts.length === 0 && <p className="bl-note">{tag ? "No articles with that topic yet." : "Articles are on the way. Check back soon."}</p>}

            {posts.length > 0 && (
              <div className="lp-grid-3">
                {posts.map((p) => (
                  <Link key={p.slug} to={`/blog/${p.slug}`} className="lp-card bl-card">
                    {p.coverImage ? <img className="bl-cover" src={p.coverImage} alt="" loading="lazy" /> : <div className="bl-cover bl-cover-empty" aria-hidden="true"><i className="fa-solid fa-pen-nib" /></div>}
                    <div className="bl-body">
                      {p.tags?.[0] && <span className="lp-tag lp-tag-live">{p.tags[0]}</span>}
                      <h3>{p.title}</h3>
                      {p.excerpt && <p>{p.excerpt}</p>}
                      <span className="lp-guide-meta">{when(p.publishedAt)} · {p.readMinutes} min read</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {page < pages && (
              <div style={{ textAlign: "center", marginTop: 32 }}>
                <button type="button" className="lp-btn lp-btn-outline" onClick={() => setPage((n) => n + 1)}>Load more articles</button>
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

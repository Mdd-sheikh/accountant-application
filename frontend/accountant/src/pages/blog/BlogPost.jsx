import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import "../../landing-page/landingpage/LandingPage.css";
import "../../landing-page/shared/subpages.css";
import "./Blog.css";
import Landing_navbar from "../../landing-page/navbar/Landing_navbar";
import Footer from "../../landing-page/footer/Footer";
import usePageMeta from "../../landing-page/shared/usePageMeta";
import { Context } from "../../context/Context";
import { SITE } from "../../config/siteConfig";
import { renderMarkdown } from "../../utils/markdown";
import ArticleReader from "./ArticleReader";

const when = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

const BlogPost = () => {
  const { slug } = useParams();
  const { API_URL, setShowLoginPopUp } = useContext(Context);
  const [post, setPost] = useState(null);
  const [more, setMore] = useState([]);
  const [state, setState] = useState("loading");          // loading | ready | missing | error
  const [copied, setCopied] = useState(false);
  const bodyRef = useRef(null);

  useEffect(() => {
    let alive = true;
    setState("loading"); setPost(null);
    axios.get(`${API_URL}/public/blog/${encodeURIComponent(slug)}`)
      .then(({ data }) => { if (alive) { setPost(data.post); setMore(data.more || []); setState("ready"); } })
      .catch((e) => alive && setState(e.response?.status === 404 ? "missing" : "error"));
    return () => { alive = false; };
  }, [API_URL, slug]);

  usePageMeta({
    title: post ? `${post.seoTitle || post.title} | ${SITE.name}` : `Blog | ${SITE.name}`,
    description: post ? (post.seoDescription || post.excerpt) : undefined,
    path: `/blog/${slug}`,
  });

  // structured data helps search engines understand the article
  useEffect(() => {
    if (!post) return undefined;
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.text = JSON.stringify({
      "@context": "https://schema.org", "@type": "Article", headline: post.title, description: post.seoDescription || post.excerpt,
      image: post.coverImage || undefined, datePublished: post.publishedAt, dateModified: post.updatedAt || post.publishedAt,
      author: { "@type": "Organization", name: post.authorName || SITE.name }, publisher: { "@type": "Organization", name: SITE.name },
      mainEntityOfPage: `${SITE.url}/blog/${post.slug}`,
    });
    document.head.appendChild(el);
    return () => el.remove();
  }, [post]);

  const html = useMemo(() => renderMarkdown(post?.content || ""), [post]);
  const url = `${SITE.url}/blog/${slug}`;
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the link is also in the address bar */ } };

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp">
        {state === "loading" && <section className="lp-section"><div className="lp-container"><div className="bl-skel bl-skel-article" /></div></section>}

        {(state === "missing" || state === "error") && (
          <section className="lp-section"><div className="lp-container" style={{ textAlign: "center" }}>
            <h1 style={{ marginBottom: 12 }}>{state === "missing" ? "We couldn't find that article" : "Something went wrong"}</h1>
            <p className="bl-note">{state === "missing" ? "It may have been moved or unpublished." : "Please try again in a moment."}</p>
            <Link to="/blog" className="lp-btn lp-btn-primary" style={{ marginTop: 18 }}>All articles</Link>
          </div></section>
        )}

        {state === "ready" && post && (
          <>
            <section className="lp-page-hero lp-article-hero">
              <div className="lp-container">
                <Link to="/blog" className="lp-back"><i className="fa-solid fa-arrow-left" /> All articles</Link>
                {post.tags?.[0] && <span className="lp-eyebrow">{post.tags[0]}</span>}
                <h1>{post.title}</h1>
                <p className="lp-lead">{when(post.publishedAt)} · {post.readMinutes} min read · {post.authorName}</p>
              </div>
            </section>

            <section className="lp-section" style={{ paddingTop: 24 }}>
              <div className="lp-container">
                <article className="lp-prose bl-prose">
                  {post.coverImage && <img className="bl-hero-img" src={post.coverImage} alt="" />}
                  <div ref={bodyRef} dangerouslySetInnerHTML={{ __html: html }} />
                  <div className="bl-share" aria-label="Share this article">
                    <span>Share</span>
                    <a href={`https://wa.me/?text=${encodeURIComponent(`${post.title} ${url}`)}`} target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-whatsapp" /> WhatsApp</a>
                    <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-linkedin-in" /> LinkedIn</a>
                    <button type="button" onClick={copy}><i className="fa-regular fa-copy" /> {copied ? "Copied" : "Copy link"}</button>
                  </div>
                  <div className="bl-cta">
                    <h3>Create GST invoices in under a minute</h3>
                    <p>Paste a WhatsApp message, snap a bill or just speak. Free to start.</p>
                    <button type="button" className="lp-btn lp-btn-primary" onClick={() => setShowLoginPopUp(true)}>Create your first invoice free</button>
                  </div>
                </article>

                {more.length > 0 && (
                  <>
                    <h2 className="bl-more-title">Keep reading</h2>
                    <div className="lp-grid-3">
                      {more.map((p) => (
                        <Link key={p.slug} to={`/blog/${p.slug}`} className="lp-card bl-card">
                          {p.coverImage ? <img className="bl-cover" src={p.coverImage} alt="" loading="lazy" /> : <div className="bl-cover bl-cover-empty" aria-hidden="true"><i className="fa-solid fa-pen-nib" /></div>}
                          <div className="bl-body"><h3>{p.title}</h3>{p.excerpt && <p>{p.excerpt}</p>}<span className="lp-guide-meta">{p.readMinutes} min read</span></div>
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </section>
          </>
        )}
      </main>
      {state === "ready" && post && <ArticleReader key={slug} rootRef={bodyRef} apiUrl={API_URL} slug={slug} ready />}
      <Footer />
    </>
  );
};

export default BlogPost;

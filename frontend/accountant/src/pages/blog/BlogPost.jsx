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
import { LangSwitch, TEXT, setBlogLang, useBlogLang } from "./blogLang";

const POLL_MS = 4000;
const POLL_MAX = 75;                 // about five minutes, then we say it is not ready

const BlogPost = () => {
  const { slug } = useParams();
  const { API_URL, setShowLoginPopUp } = useContext(Context);
  const [lang] = useBlogLang();
  const t = TEXT[lang];
  const when = (d) => new Date(d).toLocaleDateString(t.dateLocale, { day: "numeric", month: "long", year: "numeric" });
  const [post, setPost] = useState(null);
  const [more, setMore] = useState([]);
  const [state, setState] = useState("loading");          // loading | translating | ready | missing | error | hifail
  const [retry, setRetry] = useState(0);
  const [copied, setCopied] = useState(false);
  const bodyRef = useRef(null);

  useEffect(() => {
    let alive = true;
    let timer;
    let tries = 0;
    setState("loading"); setPost(null);
    const load = () => {
      axios.get(`${API_URL}/public/blog/${encodeURIComponent(slug)}`, {
        params: lang === "hi" ? { lang: "hi" } : undefined,
        validateStatus: (s) => (s >= 200 && s < 300) || s === 202,
      })
        .then(({ data, status }) => {
          if (!alive) return;
          if (status === 202) {                                  // the Hindi version is being made: ask again shortly
            setState("translating");
            if (++tries > POLL_MAX) { setState("hifail"); return; }
            timer = setTimeout(load, POLL_MS);
            return;
          }
          setPost(data.post); setMore(data.more || []); setState("ready");
        })
        .catch((e) => {
          if (!alive) return;
          const s = e.response?.status;
          setState(s === 404 ? "missing" : s === 503 && lang === "hi" ? "hifail" : "error");
        });
    };
    load();
    return () => { alive = false; clearTimeout(timer); };
  }, [API_URL, slug, lang, retry]);

  usePageMeta({
    title: post ? ((post.seoTitle || post.title).includes(SITE.name) ? (post.seoTitle || post.title) : `${post.seoTitle || post.title} | ${SITE.name}`) : `Blog | ${SITE.name}`,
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
      inLanguage: lang,
      image: post.coverImage || undefined, datePublished: post.publishedAt, dateModified: post.updatedAt || post.publishedAt,
      author: { "@type": "Organization", name: post.authorName || SITE.name }, publisher: { "@type": "Organization", name: SITE.name },
      mainEntityOfPage: `${SITE.url}/blog/${post.slug}`,
    });
    document.head.appendChild(el);
    return () => el.remove();
  }, [post, lang]);

  const html = useMemo(() => renderMarkdown(post?.content || ""), [post]);
  const url = `${SITE.url}/blog/${slug}`;
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the link is also in the address bar */ } };

  return (
    <>
      <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
      <main className="lp" lang={lang}>
        {state === "loading" && <section className="lp-section"><div className="lp-container"><div className="bl-skel bl-skel-article" /></div></section>}

        {state === "translating" && (
          <section className="lp-section"><div className="lp-container">
            <div className="bl-lang-bar"><LangSwitch /></div>
            <div className="bl-translating" role="status">
              <div className="bl-spin" aria-hidden="true" />
              <h2>{t.translating}</h2>
              <p>{t.translatingNote}</p>
            </div>
          </div></section>
        )}

        {state === "hifail" && (
          <section className="lp-section"><div className="lp-container" style={{ textAlign: "center" }}>
            <h1 style={{ marginBottom: 12 }}>{t.hiFailTitle}</h1>
            <p className="bl-note">{t.hiFailText}</p>
            <div className="bl-actions">
              <button type="button" className="lp-btn lp-btn-primary" onClick={() => setRetry((n) => n + 1)}>{t.tryAgain}</button>
              <button type="button" className="lp-btn lp-btn-outline" onClick={() => setBlogLang("en")}>{t.readEnglish}</button>
            </div>
          </div></section>
        )}

        {(state === "missing" || state === "error") && (
          <section className="lp-section"><div className="lp-container" style={{ textAlign: "center" }}>
            <h1 style={{ marginBottom: 12 }}>{state === "missing" ? t.missingTitle : t.errorTitle}</h1>
            <p className="bl-note">{state === "missing" ? t.missingText : t.errorText}</p>
            <Link to="/blog" className="lp-btn lp-btn-primary" style={{ marginTop: 18 }}>{t.allArticles}</Link>
          </div></section>
        )}

        {state === "ready" && post && (
          <>
            <section className="lp-page-hero lp-article-hero">
              <div className="lp-container">
                <Link to="/blog" className="lp-back"><i className="fa-solid fa-arrow-left" /> {t.allArticles}</Link>
                {post.tags?.[0] && <span className="lp-eyebrow">{post.tagsLocal?.[0] || post.tags[0]}</span>}
                <h1>{post.title}</h1>
                <p className="lp-lead">{when(post.publishedAt)} · {t.minRead(post.readMinutes)} · {post.authorName}</p>
                <div style={{ marginTop: 16 }}><LangSwitch /></div>
              </div>
            </section>

            <section className="lp-section" style={{ paddingTop: 24 }}>
              <div className="lp-container">
                <article className="lp-prose bl-prose">
                  {post.coverImage && <img className="bl-hero-img" src={post.coverImage} alt="" />}
                  <div ref={bodyRef} dangerouslySetInnerHTML={{ __html: html }} />
                  <div className="bl-share" aria-label={t.share}>
                    <span>{t.share}</span>
                    <a href={`https://wa.me/?text=${encodeURIComponent(`${post.title} ${url}`)}`} target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-whatsapp" /> WhatsApp</a>
                    <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-linkedin-in" /> LinkedIn</a>
                    <button type="button" onClick={copy}><i className="fa-regular fa-copy" /> {copied ? t.copied : t.copyLink}</button>
                  </div>
                  <div className="bl-cta">
                    <h3>{t.ctaTitle}</h3>
                    <p>{t.ctaText}</p>
                    <button type="button" className="lp-btn lp-btn-primary" onClick={() => setShowLoginPopUp(true)}>{t.ctaButton}</button>
                  </div>
                </article>

                {more.length > 0 && (
                  <>
                    <h2 className="bl-more-title">{t.keepReading}</h2>
                    <div className="lp-grid-3">
                      {more.map((p) => (
                        <Link key={p.slug} to={`/blog/${p.slug}`} className="lp-card bl-card">
                          {p.coverImage ? <img className="bl-cover" src={p.coverImage} alt="" loading="lazy" /> : <div className="bl-cover bl-cover-empty" aria-hidden="true"><i className="fa-solid fa-pen-nib" /></div>}
                          <div className="bl-body"><h3>{p.title}</h3>{p.excerpt && <p>{p.excerpt}</p>}<span className="lp-guide-meta">{t.minRead(p.readMinutes)}</span></div>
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
      {state === "ready" && post && <ArticleReader key={`${slug}:${lang}`} rootRef={bodyRef} apiUrl={API_URL} slug={slug} ready defaultLang={lang} />}
      <Footer />
    </>
  );
};

export default BlogPost;

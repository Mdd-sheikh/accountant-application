// Runs after `vite build`. The site is a single-page app, so every URL used to return the same empty homepage file:
// same title, same canonical ("/"), no text. Search engines that do not run JavaScript (and Google's first pass)
// saw one page. This writes a real HTML file for each public page, with its own title, description, canonical,
// hreflang, structured data and readable text inside #root. React replaces that text when the app starts.
//
// Safe to fail: if anything goes wrong the normal build is left as it was.

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const SITE_URL = "https://bookwisely.in";
const API = (process.env.VITE_API_URL || "https://accountant-application-4-ucz4.onrender.com/api").replace(/\/$/, "");

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const template = fs.readFileSync(path.join(dist, "index.html"), "utf8");

/** Fills one page into the built index.html. */
const render = ({ url, title, description, body, ogType = "website", ogImage, jsonLd = [] }) => {
  const abs = SITE_URL + url;
  let h = template;
  const swap = (re, to) => { h = h.replace(re, () => to); };
  swap(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  swap(/<meta name="description"[\s\S]*?\/>/, `<meta name="description" content="${esc(description)}" />`);
  swap(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${abs}" />`);
  // hreflang: one self-referencing set. en-IN is the market, plain "en" and x-default cover everyone else.
  swap(/<link rel="alternate" hreflang="en" href="[^"]*" \/>/, `<link rel="alternate" hreflang="en" href="${abs}" />`);
  swap(/<link rel="alternate" hreflang="en-IN" href="[^"]*" \/>/, `<link rel="alternate" hreflang="en-IN" href="${abs}" />`);
  swap(/<link rel="alternate" hreflang="x-default" href="[^"]*" \/>/, `<link rel="alternate" hreflang="x-default" href="${abs}" />`);
  swap(/<meta property="og:type" content="[^"]*" \/>/, `<meta property="og:type" content="${ogType}" />`);
  swap(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${abs}" />`);
  swap(/<meta property="og:title"\s+content="[^"]*" \/>/, `<meta property="og:title" content="${esc(title)}" />`);
  swap(/<meta property="og:description"\s+content="[^"]*" \/>/, `<meta property="og:description" content="${esc(description)}" />`);
  swap(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${esc(title)}" />`);
  swap(/<meta name="twitter:description"\s+content="[^"]*" \/>/, `<meta name="twitter:description" content="${esc(description)}" />`);
  if (ogImage) {
    swap(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${esc(ogImage)}" />`);
    swap(/<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${esc(ogImage)}" />`);
  }
  const ld = jsonLd.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`).join("\n  ");
  if (ld) swap(/<\/head>/, `  ${ld}\n</head>`);
  // the homepage's no-JavaScript text (with its own <h1>) only belongs on the homepage
  if (url !== "/") swap(/<noscript>\s*<main[^>]*>\s*<h1>[\s\S]*?<\/noscript>/, "");
  swap(/<div id="root"><\/div>/, `<div id="root"><main class="prerendered" style="max-width:760px;margin:0 auto;padding:24px 16px;font-family:system-ui,sans-serif;line-height:1.6">${body}</main></div>`);
  return h;
};

const write = (url, html) => {
  const file = url === "/" ? path.join(dist, "index.html") : path.join(dist, url.replace(/^\//, ""), "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
};

const nav = `<nav><a href="/">Home</a> · <a href="/blog">Blog</a> · <a href="/guides">Guides</a> · <a href="/billing">Pricing</a> · <a href="/free-gst-billing-software">Free GST billing software</a></nav>`;
const crumb = (items) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: items.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE_URL + url })),
});

const get = async (p) => {
  for (let i = 0; i < 3; i++) {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 60000);
      const r = await fetch(API + p, { signal: ctl.signal }); clearTimeout(t);
      if (r.ok) return await r.json();
    } catch { /* try again: a sleeping free-tier server needs a moment */ }
  }
  return null;
};

const vite = await createServer({ root, server: { middlewareMode: true }, appType: "custom", logLevel: "silent" });
let made = 0;
try {
  const { TOPICS } = await vite.ssrLoadModule("/src/content/topics.js");
  const { guides } = await vite.ssrLoadModule("/src/content/guides.js");
  const { renderMarkdown } = await vite.ssrLoadModule("/src/utils/markdown.js");
  const { FALLBACK_PLANS } = await vite.ssrLoadModule("/src/utils/planBus.js");
  const price = (k) => `₹${FALLBACK_PLANS.find((p) => p.key === k)?.price.monthly}`;
  const fill = (s) => String(s ?? "").replace(/\{std\}/g, price("standard")).replace(/\{prem\}/g, price("premium"));

  // ---- search landing pages
  for (const t of TOPICS) {
    const body = [
      nav, `<h1>${esc(t.h1)}</h1>`, `<p>${esc(fill(t.lead))}</p>`,
      ...(t.sections || []).map((s) => `<h2>${esc(s.title)}</h2>${(s.paragraphs || []).map((p) => `<p>${esc(fill(p))}</p>`).join("")}${s.bullets ? `<ul>${s.bullets.map((b) => `<li>${esc(fill(b))}</li>`).join("")}</ul>` : ""}`),
      t.steps?.length ? `<h2>How it works</h2><ol>${t.steps.map((s) => `<li>${esc(fill(s))}</li>`).join("")}</ol>` : "",
      t.faq?.length ? `<h2>Frequently asked questions</h2>${t.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(fill(f.a))}</p>`).join("")}` : "",
      t.links?.length ? `<ul>${t.links.map((l) => `<li><a href="${esc(l.to)}">${esc(l.label)}</a></li>`).join("")}</ul>` : "",
    ].join("\n");
    const jsonLd = [crumb([["Home", "/"], [t.h1, t.path]])];
    if (t.faq?.length) jsonLd.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: t.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: fill(f.a) } })) });
    write(t.path, render({ url: t.path, title: t.metaTitle, description: fill(t.metaDescription), body, jsonLd })); made++;
  }

  // ---- other public pages: at least their own title, description and canonical (not the homepage's)
  const std = FALLBACK_PLANS.find((p) => p.key === "standard")?.price.monthly;
  const prem = FALLBACK_PLANS.find((p) => p.key === "premium")?.price.monthly;
  const plain = [
    ["/about", "About Bookwisely | Free GST Invoicing for India", "About Bookwisely", "Bookwisely is a GST invoicing tool built for Indian businesses and freelancers. Learn about our mission, vision and what makes us different."],
    ["/accounting", "How to Create a GST Invoice Online in 4 Easy Steps | Bookwisely", "How to create a GST invoice online in 4 easy steps", "Set up your business, add customers and items, and create a professional GST invoice with PDF download in minutes. See how Bookwisely works, step by step."],
    ["/billing", `Bookwisely Pricing: GST Billing Software From ₹${std}/Month`, "Bookwisely pricing", `Free plan to start, Standard at ₹${std} a month and Premium at ₹${prem} a month. GST invoices, WhatsApp sharing, UPI QR and more. No hidden fees.`],
    ["/gst_billing", "GST Billing Software Features: Invoices, GST Filing, Reminders | Bookwisely", "GST billing software features", "GST tax invoices with CGST, SGST and IGST, PDF download, UPI payment QR, payment reminders, GST filing helper, team access and more. See every Bookwisely feature."],
    ["/guides", "GST Guides for Indian Businesses | Bookwisely", "GST guides for Indian businesses", "Practical, plain-English guides on GST invoicing in India: mandatory invoice fields, CGST vs SGST vs IGST, HSN codes and invoice numbering."],
    ["/resources", "Bookwisely Integrations and Resources for GST Billing", "Integrations and resources", "See how Bookwisely works with WhatsApp, UPI, email and the tools you already use, plus resources to help you run GST billing for your business."],
    ["/contact", "Contact Bookwisely | Support for GST Invoicing", "Contact Bookwisely", "Get in touch with the Bookwisely team for help with GST invoicing, your account or billing."],
    ["/privacy-policy", "Privacy Policy | Bookwisely", "Privacy policy", "How Bookwisely collects, uses and protects your information."],
    ["/terms-of-service", "Terms of Service | Bookwisely", "Terms of service", "The terms for using Bookwisely GST invoicing software."],
  ];
  for (const [url, title, h1, description] of plain) {
    const list = url === "/guides" ? `<ul>${guides.map((g) => `<li><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a></li>`).join("")}</ul>` : "";
    write(url, render({ url, title, description, body: `${nav}<h1>${esc(h1)}</h1><p>${esc(description)}</p>${list}`, jsonLd: [crumb([["Home", "/"], [h1, url]])] })); made++;
  }

  // ---- guides
  for (const g of guides) {
    const body = [nav, `<h1>${esc(g.title)}</h1>`, `<p>${esc(g.description)}</p>`, ...g.body.map((b) =>
      b.h ? `<h2>${esc(b.h)}</h2>` : b.p ? `<p>${esc(b.p)}</p>` : b.ul ? `<ul>${b.ul.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : b.ol ? `<ol>${b.ol.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : "")].join("\n");
    const url = `/guides/${g.slug}`;
    write(url, render({ url, title: `${g.title} | Bookwisely`, description: g.description, ogType: "article", body, jsonLd: [crumb([["Home", "/"], ["Guides", "/guides"], [g.title, url]]),
      { "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.description, datePublished: g.date, author: { "@type": "Organization", name: "Bookwisely" }, publisher: { "@type": "Organization", name: "Bookwisely" }, mainEntityOfPage: SITE_URL + url }] })); made++;
  }

  // ---- blog (articles live in the database, so they are fetched from the API at build time)
  const slugs = []; const cards = [];
  for (let pg = 1, pages = 1; pg <= pages && pg <= 20; pg++) {
    const j = await get(`/public/blog?page=${pg}`);
    if (!j?.posts) break;
    pages = j.pages || 1;
    for (const p of j.posts) { slugs.push(p.slug); cards.push(p); }
  }
  if (!slugs.length) console.warn("prerender: blog API not reachable, blog pages left as the app shell");
  for (const slug of slugs) {
    const j = await get(`/public/blog/${encodeURIComponent(slug)}`);
    const p = j?.post; if (!p) continue;
    const url = `/blog/${p.slug}`;
    const title = `${p.seoTitle || p.title} | Bookwisely`; const description = p.seoDescription || p.excerpt;
    const body = `${nav}<article><h1>${esc(p.title)}</h1><p>${esc(p.excerpt)}</p>${renderMarkdown(p.content)}</article>`;
    write(url, render({ url, title, description, ogType: "article", ogImage: p.coverImage, body, jsonLd: [crumb([["Home", "/"], ["Blog", "/blog"], [p.title, url]]),
      { "@context": "https://schema.org", "@type": "Article", headline: p.title, description, image: p.coverImage || undefined, datePublished: p.publishedAt, dateModified: p.updatedAt || p.publishedAt, author: { "@type": "Organization", name: p.authorName || "Bookwisely" }, publisher: { "@type": "Organization", name: "Bookwisely" }, mainEntityOfPage: SITE_URL + url }] })); made++;
  }
  if (cards.length) {
    const body = `${nav}<h1>Bookwisely blog: GST invoicing guides and how-tos</h1>${cards.map((c) => `<h2><a href="/blog/${esc(c.slug)}">${esc(c.title)}</a></h2><p>${esc(c.excerpt)}</p>`).join("")}`;
    write("/blog", render({ url: "/blog", title: "Bookwisely Blog: GST Invoicing Guides and How-Tos", description: "Practical GST invoicing guides for small businesses in India: invoice formats, reconciliation, e-invoicing, billing software and how-tos.", body, jsonLd: [crumb([["Home", "/"], ["Blog", "/blog"]])] })); made++;
  }

  // sitemap: keep the hand-written one, but add any published article it is missing
  const smPath = path.join(dist, "sitemap.xml");
  if (fs.existsSync(smPath) && slugs.length) {
    let sm = fs.readFileSync(smPath, "utf8"); const day = new Date().toISOString().slice(0, 10);
    const add = slugs.filter((s) => !sm.includes(`/blog/${s}<`)).map((s) => `  <url>\n    <loc>${SITE_URL}/blog/${s}</loc>\n    <lastmod>${day}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>\n`).join("");
    if (add) { sm = sm.replace("</urlset>", add + "</urlset>"); fs.writeFileSync(smPath, sm); console.log(`prerender: added ${add.split("<url>").length - 1} article(s) to the built sitemap`); }
  }
  console.log(`prerender: wrote ${made} pages`);
} catch (e) {
  console.warn("prerender skipped:", e.message);
} finally {
  await vite.close();
}

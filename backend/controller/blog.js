// Blog: written and published from the admin dashboard, shown on the public website.

import mongoose from "mongoose";
import { Post } from "../models/Post.js";
import { AdminLog } from "../models/AdminLog.js";
import { getSetting } from "../utils/settings.js";
import { speak } from "../utils/blogSpeech.js";
import { ensureTranslation, withTranslation } from "../utils/blogTranslate.js";

const isId = (id) => mongoose.isValidObjectId(id);
const fail = (res, status, message) => res.status(status).json({ success: false, message });

const slugify = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "post";
const minutes = (md) => Math.max(1, Math.ceil(String(md || "").trim().split(/\s+/).filter(Boolean).length / 200));
const uniqueSlug = async (base, exceptId) => {
  let slug = base, n = 2;
  // eslint-disable-next-line no-await-in-loop
  while (await Post.exists({ slug, ...(exceptId ? { _id: { $ne: exceptId } } : {}) })) slug = `${base}-${n++}`;
  return slug;
};
const audit = (req, action, detail) => AdminLog.create({ adminEmail: req.admin?.email, action, detail }).catch(() => {});

const cleanBody = (b) => ({
  title: String(b.title || "").trim().slice(0, 160),
  excerpt: String(b.excerpt || "").trim().slice(0, 320),
  content: String(b.content || "").slice(0, 120_000),
  coverImage: /^https?:\/\//.test(String(b.coverImage || "")) ? String(b.coverImage).slice(0, 500) : "",
  tags: (Array.isArray(b.tags) ? b.tags : String(b.tags || "").split(",")).map((t) => String(t).trim().toLowerCase()).filter(Boolean).slice(0, 8),
  seoTitle: String(b.seoTitle || "").trim().slice(0, 70),
  seoDescription: String(b.seoDescription || "").trim().slice(0, 170),
  authorName: String(b.authorName || "").trim().slice(0, 60) || "Bookwise Team",
});

// ───────────────────────────── admin ─────────────────────────────
export const adminListPosts = async (req, res) => {
  const posts = await Post.find().sort({ updatedAt: -1 }).select("-content -translations").lean();
  const live = posts.filter((p) => p.status === "published" && (!p.publishedAt || new Date(p.publishedAt) <= new Date()));
  const stats = {
    total: posts.length,
    published: live.length,
    drafts: posts.filter((p) => p.status !== "published").length,
    totalViews: posts.reduce((s, p) => s + (p.views || 0), 0),
    top: [...posts].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5).map((p) => ({ _id: p._id, title: p.title, slug: p.slug, views: p.views || 0 })),
  };
  res.status(200).json({ success: true, posts, stats });
};

export const adminGetPost = async (req, res) => {
  if (!isId(req.params.id)) return fail(res, 400, "Invalid id");
  const post = await Post.findById(req.params.id).lean();
  if (!post) return fail(res, 404, "Post not found");
  res.status(200).json({ success: true, post });
};

// POST /admin/posts  and  PUT /admin/posts/:id   { title, content, status: "draft" | "published", publishedAt? ... }
export const adminSavePost = async (req, res) => {
  try {
    const id = req.params.id;
    if (id && !isId(id)) return fail(res, 400, "Invalid id");
    const data = cleanBody(req.body);
    if (data.title.length < 3) return fail(res, 400, "Give the article a title");
    const publish = req.body.status === "published";
    if (publish && data.content.trim().length < 50) return fail(res, 400, "Write a bit more before publishing (at least a short paragraph).");

    let post = id ? await Post.findById(id) : null;
    if (id && !post) return fail(res, 404, "Post not found");
    if (!post) post = new Post();

    Object.assign(post, data, { readMinutes: minutes(data.content) });
    const wantsSlug = req.body.slug ? slugify(req.body.slug) : "";
    if (!post.slug || (wantsSlug && wantsSlug !== post.slug)) post.slug = await uniqueSlug(wantsSlug || slugify(data.title), post._id);

    const wasPublished = post.status === "published";
    post.status = publish ? "published" : "draft";
    if (publish) {
      const when = req.body.publishedAt ? new Date(req.body.publishedAt) : null;
      post.publishedAt = when && !Number.isNaN(when.getTime()) ? when : (post.publishedAt || new Date());
    }
    await post.save();
    audit(req, publish ? (wasPublished ? "Updated published article" : "Published article") : "Saved draft", `${post.title} (/blog/${post.slug})`);
    res.status(id ? 200 : 201).json({ success: true, post });
  } catch (error) {
    console.error("ADMIN POST ERROR 👉", error.message);
    fail(res, 500, "Could not save the article");
  }
};

export const adminDeletePost = async (req, res) => {
  if (!isId(req.params.id)) return fail(res, 400, "Invalid id");
  const post = await Post.findByIdAndDelete(req.params.id);
  if (!post) return fail(res, 404, "Post not found");
  audit(req, "Deleted article", post.title);
  res.status(200).json({ success: true });
};

// image uploaded by multer-storage-cloudinary
export const adminUploadImage = (req, res) => {
  if (!req.file) return fail(res, 400, "Choose an image first");
  res.status(201).json({ success: true, url: req.file.path || req.file.location });
};

// ───────────────────────────── public website ─────────────────────────────
const live = () => ({ status: "published", publishedAt: { $lte: new Date() } });

export const publicListPosts = async (req, res) => {
  try {
    const limit = 12;
    const pg = Math.max(1, parseInt(req.query.page) || 1);
    const filter = live();
    const tag = String(req.query.tag || "").trim().toLowerCase();
    if (tag) filter.tags = tag;
    const [total, posts, tags] = await Promise.all([
      Post.countDocuments(filter),
      Post.find(filter).sort({ publishedAt: -1 }).skip((pg - 1) * limit).limit(limit).select("title slug excerpt coverImage tags publishedAt readMinutes authorName translations.hi.title translations.hi.excerpt translations.hi.tags translations.hi.srcTitle").lean(),
      Post.distinct("tags", live()),
    ]);
    const lang = req.query.lang === "hi" ? "hi" : null;
    res.setHeader("Cache-Control", "public, max-age=60");
    res.status(200).json({ success: true, posts: posts.map((p) => withTranslation(p, lang)), tags: tags.sort(), total, page: pg, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) { fail(res, 500, "Could not load articles"); }
};

export const publicGetPost = async (req, res) => {
  try {
    const slug = String(req.params.slug || "").toLowerCase();
    const lang = req.query.lang === "hi" ? "hi" : null;
    const post = await Post.findOne({ slug, ...live() }).lean();
    if (!post) return fail(res, 404, "This article could not be found.");

    // Hindi is translated the first time somebody asks for it, then kept. While that runs the page polls.
    if (lang) {
      const state = ensureTranslation(post, lang);
      if (state !== "ready") {
        res.setHeader("Cache-Control", "no-store");
        return res.status(state === "working" ? 202 : 503).json({ success: false, status: state, message: state === "working" ? "Translating this article into Hindi…" : "The Hindi version isn't available right now. Please try again in a minute." });
      }
    }

    Post.updateOne({ _id: post._id }, { $inc: { views: 1 } }).catch(() => {});
    const more = await Post.find({ ...live(), _id: { $ne: post._id } }).sort({ publishedAt: -1 }).limit(3)
      .select("title slug excerpt coverImage publishedAt readMinutes tags translations.hi.title translations.hi.excerpt translations.hi.tags translations.hi.srcTitle").lean();
    res.setHeader("Cache-Control", "public, max-age=60");
    res.status(200).json({ success: true, post: { ...withTranslation(post, lang), views: undefined }, more: more.map((p) => withTranslation(p, lang)) });
  } catch (error) { fail(res, 500, "Could not load this article"); }
};

export const publicAnnouncement = async (req, res) => {
  try {
    const a = await getSetting("announcement");
    res.setHeader("Cache-Control", "public, max-age=60");
    res.status(200).json({ success: true, announcement: a?.active && a.text ? a : null });
  } catch { res.status(200).json({ success: true, announcement: null }); }
};

// ───────────────────────────── read aloud ─────────────────────────────
// POST /public/blog/:slug/speak  { text, lang: "en" | "hi" }  ->  audio/wav
// The text must come from the article itself, so this cannot be used as a free text-to-speech service.
const words = (s) => String(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];

export const publicSpeak = async (req, res) => {
  try {
    const slug = String(req.params.slug || "").toLowerCase();
    const lang = req.body?.lang === "hi" ? "hi" : req.body?.lang === "en" ? "en" : null;
    const text = String(req.body?.text || "").replace(/\s+/g, " ").trim();
    if (!lang) return fail(res, 400, "Choose English or Hindi");
    if (text.length < 2 || text.length > 2000) return fail(res, 400, "That passage is too long to read at once");

    const post = await Post.findOne({ slug, ...live() }).select("title excerpt content translations").lean();
    if (!post) return fail(res, 404, "This article could not be found.");

    const hi = post.translations?.hi;
    const known = new Set(words(`${post.title} ${post.excerpt} ${post.content} ${hi ? `${hi.title} ${hi.excerpt} ${hi.content}` : ""}`));
    const mine = words(text);
    const hits = mine.filter((w) => known.has(w)).length;
    if (!mine.length || hits / mine.length < 0.9) return fail(res, 400, "That text is not part of this article");

    const audio = await speak(text, lang);
    res.setHeader("Content-Type", "audio/wav");
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.setHeader("X-Voice", "gemini");
    res.status(200).send(audio);
  } catch (error) {
    const status = error.status || 500;
    res.status(status).json({ success: false, code: error.code || "error", message: status === 500 ? "Could not read this aloud" : error.message });
  }
};

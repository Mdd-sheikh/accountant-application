// Publishes (or updates) one blog article in the database. Only this one article is touched; other posts are left alone.
//
//   node scripts/publish-post.js scripts/posts/<file>.js --dry     check it and print a summary, touches nothing
//   node scripts/publish-post.js scripts/posts/<file>.js           publish it now
//   node scripts/publish-post.js scripts/posts/<file>.js --draft   save it as a draft to read in the admin first
//
// Run again to update the same article: a post with the same slug is changed in place, and keeps its original publish date.
import "dotenv/config";
import path from "path";
import { pathToFileURL } from "url";
import mongoose from "mongoose";
import { Post } from "../models/Post.js";
import DbConeection from "../config/db.js";
import { translatePost, translationConfigured } from "../utils/blogTranslate.js";

const file = process.argv.find((a) => a.endsWith(".js") && !a.endsWith("publish-post.js"));
const dry = process.argv.includes("--dry");
const draft = process.argv.includes("--draft");
if (!file) { console.error("Give the article file, e.g. scripts/posts/my-article.js"); process.exit(1); }

const post = (await import(pathToFileURL(path.resolve(file)).href)).default;
const words = post.content.trim().split(/\s+/).length;
const readMinutes = Math.max(1, Math.ceil(words / 200));

// the same limits as the Post model, so a mistake shows up here and not halfway through saving
const problems = [];
if (!post.slug || !/^[a-z0-9-]+$/.test(post.slug)) problems.push("slug must be lowercase letters, numbers and hyphens");
if (!post.title || post.title.length > 160) problems.push(`title is ${post.title?.length} characters (max 160)`);
if (post.excerpt.length > 320) problems.push(`excerpt is ${post.excerpt.length} characters (max 320)`);
if (post.seoTitle.length > 70) problems.push(`seoTitle is ${post.seoTitle.length} characters (max 70)`);
if (post.seoDescription.length > 170) problems.push(`seoDescription is ${post.seoDescription.length} characters (max 170)`);
if (post.tags.some((t) => t.length > 30)) problems.push("a tag is longer than 30 characters");

console.log(`${post.slug}\n  title ${post.title.length} | seo ${post.seoTitle.length}/${post.seoDescription.length} | excerpt ${post.excerpt.length} | ${words} words | ${readMinutes} min read`);
if (problems.length) { console.error("Fix these first:\n - " + problems.join("\n - ")); process.exit(1); }
if (dry) process.exit(0);

await DbConeection();
const existing = await Post.findOne({ slug: post.slug }).select("publishedAt status").lean();
const doc = {
  ...post,
  readMinutes,
  status: draft ? "draft" : "published",
  publishedAt: draft ? existing?.publishedAt : (existing?.publishedAt || new Date()),
};
const saved = await Post.findOneAndUpdate({ slug: post.slug }, doc, { upsert: true, new: true, setDefaultsOnInsert: true }).lean();
console.log(`${existing ? "updated" : "created"} as ${doc.status}: /blog/${post.slug}`);

// make the Hindi version now, so the first Hindi reader does not have to wait (skip with --no-translate)
if (!draft && !process.argv.includes("--no-translate") && translationConfigured()) {
  try {
    const t = await translatePost(saved, "hi");
    await Post.updateOne({ _id: saved._id }, { $set: { "translations.hi": t } });
    console.log(`Hindi version ready: ${t.title}`);
  } catch (e) { console.error(`Hindi version not made (${String(e.message).slice(0, 120)}). It is made when the first reader asks, or run scripts/translate-posts.js.`); }
}
await mongoose.disconnect();

// Adds the four step-by-step articles (see blog-posts.js) to the blog.
//
//   node scripts/seed-blog.js            publish them now
//   node scripts/seed-blog.js --draft    save them as drafts so you can read them in the admin first
//   node scripts/seed-blog.js --dry      only check the articles and print a summary; touches nothing
//
// Safe to run again: an article with the same slug is updated, never duplicated.
// Deploy the website first, because the screenshots are served from it (public/blog-images).
import "dotenv/config";
import mongoose from "mongoose";
import { POSTS } from "./blog-posts.js";
import { Post } from "../models/Post.js";
import DbConeection from "../config/db.js";

const draft = process.argv.includes("--draft");
const dry = process.argv.includes("--dry");
const words = (md) => md.trim().split(/\s+/).length;

if (dry) {
  for (const p of POSTS) console.log(`${p.slug}\n  ${p.title.length} chars title | seo ${p.seoTitle.length}/${p.seoDescription.length} | ${words(p.content)} words | ${Math.max(1, Math.ceil(words(p.content) / 200))} min`);
  process.exit(0);
}

await DbConeection();
const base = Date.now();
for (const [i, p] of POSTS.entries()) {
  const doc = {
    ...p,
    readMinutes: Math.max(1, Math.ceil(words(p.content) / 200)),
    status: draft ? "draft" : "published",
    publishedAt: new Date(base - (POSTS.length - 1 - i) * 60 * 60 * 1000),   // later articles in the list are the newest
    authorName: "Bookwisely Team",
  };
  await Post.findOneAndUpdate({ slug: p.slug }, doc, { upsert: true, new: true, setDefaultsOnInsert: true });
  console.log(`${draft ? "saved draft " : "published   "} /blog/${p.slug}`);
}
await mongoose.disconnect();

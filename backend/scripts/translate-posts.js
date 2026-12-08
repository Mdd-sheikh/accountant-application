// Translates blog articles into Hindi and stores the result with each article, so readers get it instantly.
// Articles that already have an up-to-date translation are skipped; an edited article is translated again.
//
//   node scripts/translate-posts.js                  every published article
//   node scripts/translate-posts.js <slug> [<slug>]  only these
//   node scripts/translate-posts.js --dry            list what would be translated, change nothing
//   node scripts/translate-posts.js <slug> --force   translate again even if it is up to date
import "dotenv/config";
import mongoose from "mongoose";
import { Post } from "../models/Post.js";
import DbConeection from "../config/db.js";
import { freshTranslation, translatePost, translationConfigured } from "../utils/blogTranslate.js";

const dry = process.argv.includes("--dry");
const force = process.argv.includes("--force");
const slugs = process.argv.slice(2).filter((a) => !a.startsWith("--") && !a.endsWith(".js"));
if (!translationConfigured()) { console.error("GEMINI_API_KEY is not set."); process.exit(1); }

await DbConeection();
const posts = await Post.find({ status: "published", ...(slugs.length ? { slug: { $in: slugs } } : {}) }).lean();
let ok = 0, skipped = 0, failed = 0;
for (const post of posts) {
  if (!force && freshTranslation(post, "hi")) { skipped += 1; console.log(`skip   ${post.slug} (already translated)`); continue; }
  if (dry) { console.log(`would translate ${post.slug}`); continue; }
  const t0 = Date.now();
  try {
    const t = await translatePost(post, "hi");
    await Post.updateOne({ _id: post._id }, { $set: { "translations.hi": t } });
    ok += 1; console.log(`done   ${post.slug} (${Math.round((Date.now() - t0) / 1000)}s) → ${t.title}`);
  } catch (e) { failed += 1; console.error(`FAILED ${post.slug}: ${String(e.message).slice(0, 200)}`); }
}
console.log(`\ntranslated ${ok}, skipped ${skipped}, failed ${failed}`);
await mongoose.disconnect();

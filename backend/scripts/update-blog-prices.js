// Brings the two pricing articles in the database in line with the prices in blog-posts-more.js.
// Only the text fields change. Dates, tags, images, status and every other article are left alone.
//
//   node scripts/update-blog-prices.js --dry     show what would change
//   node scripts/update-blog-prices.js           apply it
import "dotenv/config";
import mongoose from "mongoose";
import { MORE } from "./blog-posts-more.js";
import { Post } from "../models/Post.js";
import DbConeection from "../config/db.js";

const SLUGS = ["bookwise-premium-plan-features-and-price", "gst-invoicing-software-from-30-rupees-a-month"];
const FIELDS = ["title", "excerpt", "seoTitle", "seoDescription", "content"];
const dry = process.argv.includes("--dry");

await DbConeection();
for (const slug of SLUGS) {
  const next = MORE.find((p) => p.slug === slug);
  const cur = await Post.findOne({ slug }).lean();
  if (!next || !cur) { console.log(`skip ${slug}: ${!next ? "not in script" : "not in database"}`); continue; }
  const changed = FIELDS.filter((f) => cur[f] !== next[f]);
  console.log(`${slug} [${cur.status}] changes: ${changed.join(", ") || "none"}`);
  if (!dry && changed.length) await Post.updateOne({ slug }, { $set: Object.fromEntries(changed.map((f) => [f, next[f]])) });
}
await mongoose.disconnect();

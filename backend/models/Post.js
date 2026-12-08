import mongoose from "mongoose";

/** A blog article written in the admin dashboard and shown on the public website once published. */
const postSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
  excerpt: { type: String, trim: true, maxlength: 320, default: "" },
  content: { type: String, default: "" },                 // Markdown
  coverImage: { type: String, default: "" },
  tags: [{ type: String, trim: true, maxlength: 30 }],
  status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
  publishedAt: Date,
  authorName: { type: String, default: "Bookwise Team" },
  seoTitle: { type: String, trim: true, maxlength: 70, default: "" },
  seoDescription: { type: String, trim: true, maxlength: 170, default: "" },
  readMinutes: { type: Number, default: 1 },
  views: { type: Number, default: 0 },
  // machine translations of the article, keyed by language ("hi"). Each holds title, excerpt, content, tags, seo fields
  // and sourceHash, the hash of the English text it was made from, so an edited article is translated again.
  translations: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

postSchema.index({ status: 1, publishedAt: -1 });

export const Post = mongoose.model("post", postSchema);

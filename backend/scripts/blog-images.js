// Cloudinary links for the blog screenshots. blog-images.json is written by scripts/upload-blog-images.js.
import fs from "fs";

const map = JSON.parse(fs.readFileSync(new URL("./blog-images.json", import.meta.url), "utf8"));

// url("smartfill-1-open") -> the Cloudinary link
export const url = (name) => {
  if (!map[name]) throw new Error(`No Cloudinary image named "${name}". Run: node scripts/upload-blog-images.js`);
  return map[name];
};

// img("smartfill-1-open", "alt text") -> a markdown image for the article body
export const img = (name, alt) => `![${alt}](${url(name)})`;

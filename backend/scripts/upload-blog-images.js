// Uploads the screenshots in a folder you give it to Cloudinary (folder "blog") and
// writes scripts/blog-images.json = { "<file name without .jpg>": "<cloudinary url>" }, which the article files read.
//
//   node scripts/upload-blog-images.js <folder>            upload every image not already on Cloudinary
//   node scripts/upload-blog-images.js <folder> --force    upload again and replace them
import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import cloudinary from "../config/cloudary.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(process.argv.slice(2).find((a) => !a.startsWith("--")) || "");
if (!process.argv.slice(2).find((a) => !a.startsWith("--"))) { console.error("Give the folder with the screenshots: node scripts/upload-blog-images.js <folder>"); process.exit(1); }
const mapFile = path.join(here, "blog-images.json");
const force = process.argv.includes("--force");

const map = fs.existsSync(mapFile) ? JSON.parse(fs.readFileSync(mapFile, "utf8")) : {};
const files = fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();

for (const f of files) {
  const name = path.parse(f).name;
  if (map[name] && !force) { console.log(`skip   ${name}`); continue; }
  try {
    const r = await cloudinary.uploader.upload(path.join(dir, f), { folder: "blog", public_id: name, overwrite: true, resource_type: "image" });
    map[name] = r.secure_url;
    console.log(`upload ${name} -> ${r.secure_url}`);
  } catch (e) {
    console.error(`FAILED ${name}: ${e.message || e.error?.message}`);
  }
  fs.writeFileSync(mapFile, JSON.stringify(map, null, 2));
}
console.log(`${Object.keys(map).length} images in ${mapFile}`);

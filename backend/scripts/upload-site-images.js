// Uploads the website's hero screenshots to Cloudinary (folder "site") and prints their public ids.
//   node scripts/upload-site-images.js <file> [<file> ...]
import "dotenv/config";
import path from "path";
import cloudinary from "../config/cloudary.js";

const files = process.argv.slice(2);
if (!files.length) { console.error("Give the image files: node scripts/upload-site-images.js <file> ..."); process.exit(1); }
for (const f of files) {
  const r = await cloudinary.uploader.upload(path.resolve(f), { folder: "site", public_id: path.parse(f).name, overwrite: true, resource_type: "image" });
  console.log(`${r.public_id}  ${r.width}x${r.height}  ${r.bytes} bytes  v${r.version}\n  ${r.secure_url}`);
}

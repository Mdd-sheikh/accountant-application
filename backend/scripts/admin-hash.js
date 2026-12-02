// Makes a bcrypt hash for ADMIN_PASSWORD_HASH so the plain password never has to sit in the server's environment.
//   node scripts/admin-hash.js "your long password"
import bcrypt from "bcrypt";
const pw = process.argv[2];
if (!pw || pw.length < 12) { console.error("Give a password of at least 12 characters:  node scripts/admin-hash.js \"your long password\""); process.exit(1); }
console.log(await bcrypt.hash(pw, 12));

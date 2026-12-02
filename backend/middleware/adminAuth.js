// Super-admin access. Completely separate from customer accounts:
//   • credentials come from the server's environment (ADMIN_EMAIL + ADMIN_PASSWORD or ADMIN_PASSWORD_HASH)
//   • the token is signed with a DIFFERENT secret, so a customer's token can never open the admin,
//     and an admin token is useless on the customer API.
import jwt from "jsonwebtoken";
import crypto from "crypto";
import bcrypt from "bcrypt";

const clean = (v) => String(v || "").trim().replace(/^["']+|["']+$/g, "").trim();

const secret = () => {
  const base = clean(process.env.ADMIN_JWT_SECRET) || clean(process.env.JWT_SECRET);
  return base ? `${base}:bookwise-admin` : "";
};

export const adminConfigured = () => !!(clean(process.env.ADMIN_EMAIL) && (clean(process.env.ADMIN_PASSWORD) || clean(process.env.ADMIN_PASSWORD_HASH)) && secret());

const safeEqual = (a, b) => {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
};

/** True when the email and password match the ones in the environment. */
export const checkAdminLogin = async (email, password) => {
  if (!adminConfigured()) return false;
  const emailOk = safeEqual(String(email || "").trim().toLowerCase(), clean(process.env.ADMIN_EMAIL).toLowerCase());
  const hash = clean(process.env.ADMIN_PASSWORD_HASH);
  const passOk = hash ? await bcrypt.compare(String(password || ""), hash).catch(() => false) : safeEqual(password || "", clean(process.env.ADMIN_PASSWORD));
  return emailOk && passOk;
};

export const signAdminToken = (email) => jwt.sign({ typ: "admin", email }, secret(), { expiresIn: "12h" });

/** Use on every /api/admin route except login. */
const adminAuth = (req, res, next) => {
  try {
    if (!adminConfigured()) return res.status(503).json({ success: false, code: "ADMIN_OFF", message: "Admin access is not set up on this server yet." });
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) return res.status(401).json({ success: false, code: "ADMIN_AUTH", message: "Please sign in" });
    const decoded = jwt.verify(header.split(" ")[1], secret());
    if (decoded.typ !== "admin") throw new Error("not an admin token");
    req.admin = { email: decoded.email };
    next();
  } catch {
    res.status(401).json({ success: false, code: "ADMIN_AUTH", message: "Your admin session has expired. Please sign in again." });
  }
};

export default adminAuth;

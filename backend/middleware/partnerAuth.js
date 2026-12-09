// Partner access. A partner token is signed with its own secret, so it can never open a customer account
// or the admin, and a customer's or admin's token is useless here.
import jwt from "jsonwebtoken";
import { Partner } from "../models/partner.js";

const secret = () => (process.env.JWT_SECRET ? `${process.env.JWT_SECRET}:bookwise-partner` : "");

export const signPartnerToken = (partner) => jwt.sign({ typ: "partner", pid: String(partner._id) }, secret(), { expiresIn: "7d" });

/** Loads req.partner. Pending, rejected and suspended partners may sign in (to see their status) but earn and withdraw nothing. */
const partnerAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) return res.status(401).json({ success: false, code: "PARTNER_AUTH", message: "Please sign in" });
    const decoded = jwt.verify(header.split(" ")[1], secret());
    if (decoded.typ !== "partner") throw new Error("not a partner token");
    const partner = await Partner.findById(decoded.pid);
    if (!partner) return res.status(401).json({ success: false, code: "PARTNER_AUTH", message: "Account not found" });
    req.partner = partner;
    next();
  } catch {
    res.status(401).json({ success: false, code: "PARTNER_AUTH", message: "Your session has expired. Please sign in again." });
  }
};

/** Use after partnerAuth on anything that needs an approved partner. */
export const requireApproved = (req, res, next) => {
  if (req.partner?.status !== "approved") {
    return res.status(403).json({ success: false, message: "Your partner account is not active, so this is not available." });
  }
  next();
};

export default partnerAuth;

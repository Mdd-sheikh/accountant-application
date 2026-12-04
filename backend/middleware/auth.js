import jwt from "jsonwebtoken";
import { UserRegister } from "../models/User.js";
import { tokenIsCurrent } from "../utils/session.js";

/**
 * Verifies the token and loads who is calling.
 *
 *   req.actor  the person who logged in (owner or team member)
 *   req.user   the ACCOUNT whose data is being worked on — for a team member
 *              this is their employer's account, so every existing controller
 *              keeps scoping data by req.user._id without any change
 *   req.userId same as req.user._id
 *   req.role   "owner" | "admin" | "staff" | "viewer"
 */
const auth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                code: "AUTH", message: "Authorization token missing"
            });
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const actor = await UserRegister.findById(decoded.userId).select("-password");
        if (!actor) {
            return res.status(401).json({ success: false, code: "AUTH", message: "User not found" });
        }
        // signed out on purpose from another device (or the password changed since): this token no longer counts
        if (!tokenIsCurrent(decoded, actor)) {
            return res.status(401).json({ success: false, code: "AUTH", message: "You were signed out of this device. Please sign in again." });
        }
        if (actor.suspended) {
            return res.status(403).json({ success: false, code: "SUSPENDED", message: "This account has been suspended. Please contact support." });
        }
        if (actor.active === false) {
            return res.status(403).json({ success: false, message: "Your access has been switched off by the account owner" });
        }

        let account = actor;
        let role = "owner";

        if (actor.ownerId) {
            account = await UserRegister.findById(actor.ownerId).select("-password");
            if (!account) {
                return res.status(401).json({ success: false, code: "AUTH", message: "The account you belong to no longer exists" });
            }
            role = actor.role || "viewer";
        }

        if (account.suspended) {
            return res.status(403).json({ success: false, code: "SUSPENDED", message: "This account has been suspended. Please contact support." });
        }

        // remember who is active (at most once every 10 minutes per person), for the admin's usage numbers
        const stale = (u) => !u.lastSeenAt || Date.now() - new Date(u.lastSeenAt).getTime() > 10 * 60 * 1000;
        if (stale(actor)) UserRegister.updateOne({ _id: actor._id }, { lastSeenAt: new Date() }).catch(() => {});
        if (account._id !== actor._id && stale(account)) UserRegister.updateOne({ _id: account._id }, { lastSeenAt: new Date() }).catch(() => {});

        // role limits
        if (role === "viewer" && req.method !== "GET") {
            return res.status(403).json({ success: false, message: "Your role is view-only, so you cannot make changes" });
        }
        if (role === "staff" && req.method === "DELETE") {
            return res.status(403).json({ success: false, message: "Your role cannot delete records. Ask an admin or the owner." });
        }

        req.actor = actor;
        req.user = account;
        req.userId = account._id;
        req.role = role;

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            code: "AUTH", message: "Invalid or expired token"
        });
    }
};

/** Use after `auth` on routes only some roles may call. */
export const requireRole = (...roles) => (req, res, next) => {
    if (!roles.includes(req.role)) {
        return res.status(403).json({ success: false, message: "You do not have permission to do this" });
    }
    next();
};

export default auth;

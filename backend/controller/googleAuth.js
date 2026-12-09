// "Continue with Google". The browser gets a signed ID token from Google; this file checks it
// (signature, expiry, and that it was issued for OUR app) and then signs the person in or creates their account.
//
//   GOOGLE_CLIENT_ID   the OAuth "Web application" client ID from Google Cloud Console
//                      (the same value the frontend has as VITE_GOOGLE_CLIENT_ID)

import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { UserRegister } from "../models/User.js";
import { attachReferral } from "../utils/partnerProgram.js";
import { signUserToken } from "../utils/session.js";

const clientId = () => String(process.env.GOOGLE_CLIENT_ID || "").trim().replace(/^["']+|["']+$/g, "").trim();
export const googleConfigured = () => !!clientId();

let client;
const verifier = () => (client ||= new OAuth2Client());

const fail = (res, status, message, extra = {}) => res.status(status).json({ success: false, message, ...extra });

// GET /user/google/config  — lets the app know whether to show the Google button
export const GoogleConfig = (_req, res) => res.status(200).json({ success: true, enabled: googleConfigured(), clientId: googleConfigured() ? clientId() : "" });

// POST /user/google   { credential }
export const GoogleLogin = async (req, res) => {
  try {
    if (!googleConfigured()) {
      return fail(res, 501, "Google sign-in isn't set up on this server yet. Please use your email instead.", { code: "GOOGLE_NOT_CONFIGURED" });
    }

    const credential = String(req.body.credential || "");
    if (!credential || credential.length > 4096) return fail(res, 400, "Google did not send a sign-in. Please try again.");

    let payload;
    try {
      const ticket = await verifier().verifyIdToken({ idToken: credential, audience: clientId() });
      payload = ticket.getPayload();
    } catch (err) {
      console.error("GOOGLE VERIFY ERROR 👉", err.message);
      return fail(res, 401, "We couldn't verify your Google sign-in. Please try again.");
    }

    const email = String(payload?.email || "").toLowerCase().trim();
    if (!payload?.sub || !email || payload.email_verified !== true) {
      return fail(res, 401, "Your Google email isn't verified, so we can't use it to sign you in.");
    }

    // 1) already linked to this Google account, 2) same email as an existing account, 3) brand new
    let user = await UserRegister.findOne({ googleId: payload.sub });
    let created = false;
    if (!user) {
      user = await UserRegister.findOne({ email });
      if (user) {
        if (user.googleId && user.googleId !== payload.sub) {
          return fail(res, 409, "That email is linked to a different Google account.");
        }
        user.googleId = payload.sub;                     // the email is verified by Google, so it is safe to link
        await user.save();
      } else {
        user = await UserRegister.create({
          name: String(payload.name || email.split("@")[0]).trim().slice(0, 80) || "Bookwise user",
          email,
          googleId: payload.sub,
          ...(await attachReferral(req.body?.ref, { email })),     // only a brand-new account can be attributed to a partner
        });
        created = true;
      }
    }

    if (user.active === false) return fail(res, 403, "Your access has been switched off by the account owner");

    const token = signUserToken(user, created ? "1d" : "7h");
    res.status(created ? 201 : 200).json({
      success: true,
      message: created ? "User registered successfully" : "Login successful",
      token,
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.ownerId ? user.role : "owner" },
    });
  } catch (error) {
    if (error?.code === 11000) return fail(res, 409, "This account already exists. Please sign in again.");
    console.error("GOOGLE LOGIN ERROR 👉", error.message);
    fail(res, 500, "Something went wrong. Please try again.");
  }
};

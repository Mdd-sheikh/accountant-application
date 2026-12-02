// Sign in or register with a mobile number. No password is involved: a 6-digit code is sent to the phone.
// Delivery (SMS / WhatsApp / local dev) lives in utils/otp.js.

import jwt from "jsonwebtoken";
import { UserRegister } from "../models/User.js";
import { Otp } from "../models/Otp.js";
import { toWhatsAppNumber, maskPhone } from "../utils/whatsapp.js";
import {
  otpProvider, widgetConfig, verifyWidgetToken, generateCode, hashCode, codeMatches, deliverCode,
  OTP_LENGTH, OTP_TTL_MS, RESEND_MS, MAX_SENDS_PER_HOUR, MAX_TRIES,
} from "../utils/otp.js";

const HOUR = 60 * 60 * 1000;
const fail = (res, status, message, extra = {}) => res.status(status).json({ success: false, message, ...extra });

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.ownerId ? u.role : "owner",
});

// Is this number allowed to start a login / registration? Returns { name } or { error: { status, message, extra } }.
const precheck = async (phone, purpose, rawName) => {
  const err = (status, message, extra = {}) => ({ error: { status, message, extra } });
  const user = await UserRegister.findOne({ phone });
  if (purpose === "login") {
    if (!user) return err(404, "This mobile number isn't registered yet. Create an account first.", { code: "NOT_REGISTERED" });
    if (user.active === false) return err(403, "Your access has been switched off by the account owner");
    return { name: "" };
  }
  if (user) return err(409, "This mobile number is already registered. Please sign in.", { code: "ALREADY_REGISTERED" });
  const name = String(rawName || "").trim();
  if (name.length < 2) return err(400, "Enter your name");
  if (name.length > 80) return err(400, "That name is too long");
  return { name };
};

// Once the number is proven, sign the person in (login) or create the account (register).
const completeAuth = async (res, phone, purpose, rawName) => {
  if (purpose === "login") {
    const user = await UserRegister.findOne({ phone });
    if (!user) return fail(res, 404, "This mobile number isn't registered yet. Create an account first.", { code: "NOT_REGISTERED" });
    if (user.active === false) return fail(res, 403, "Your access has been switched off by the account owner");

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "7h" });
    return res.status(200).json({ success: true, message: "Login successful", token, user: publicUser(user) });
  }

  if (await UserRegister.findOne({ phone })) return fail(res, 409, "This mobile number is already registered. Please sign in.", { code: "ALREADY_REGISTERED" });
  const name = String(rawName || "").trim();
  if (name.length < 2) return fail(res, 400, "Enter your name");

  const user = await UserRegister.create({ name, phone });
  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" });
  res.status(201).json({ success: true, message: "User registered successfully", token, user: publicUser(user) });
};

// POST /user/otp/send   { phone, purpose: "login" | "register", name? }
export const SendOtp = async (req, res) => {
  try {
    const purpose = req.body.purpose === "register" ? "register" : "login";
    const phone = toWhatsAppNumber(req.body.phone);
    if (!phone) return fail(res, 400, "Enter a valid 10-digit mobile number");

    if (!otpProvider()) {
      return fail(res, 501, "Mobile OTP isn't set up on this server yet. Please use your email instead.", { code: "OTP_NOT_CONFIGURED" });
    }

    const checked = await precheck(phone, purpose, req.body.name);
    if (checked.error) return fail(res, checked.error.status, checked.error.message, checked.error.extra);
    const name = checked.name;

    const now = Date.now();
    const rec = await Otp.findOne({ phone, purpose });

    if (rec) {
      const wait = RESEND_MS - (now - rec.lastSentAt.getTime());
      if (wait > 0) return fail(res, 429, `Please wait ${Math.ceil(wait / 1000)} seconds before asking for another code.`, { retryIn: Math.ceil(wait / 1000) });
      if (now - rec.windowStart.getTime() < HOUR && rec.sentInWindow >= MAX_SENDS_PER_HOUR) {
        return fail(res, 429, "Too many codes were requested for this number. Please try again in an hour.");
      }
    }

    const code = generateCode();
    const sent = await deliverCode({ phone, code });
    if (!sent.ok) return fail(res, 502, "We couldn't send the code right now. Please try again in a moment.");

    const freshWindow = !rec || now - rec.windowStart.getTime() >= HOUR;
    const windowStart = freshWindow ? new Date(now) : rec.windowStart;
    await Otp.findOneAndUpdate(
      { phone, purpose },
      {
        $set: {
          hash: hashCode(phone, code),
          name,
          attempts: 0,
          codeExpiresAt: new Date(now + OTP_TTL_MS),
          lastSentAt: new Date(now),
          windowStart,
          sentInWindow: freshWindow ? 1 : rec.sentInWindow + 1,
          purgeAt: new Date(windowStart.getTime() + HOUR + OTP_TTL_MS),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({
      success: true,
      message: `We sent a ${OTP_LENGTH}-digit code to ${maskPhone(phone)}`,
      resendIn: Math.round(RESEND_MS / 1000),
      expiresIn: Math.round(OTP_TTL_MS / 1000),
      ...(sent.via === "dev" ? { devOtp: code } : {}),            // local testing only, see utils/otp.js
    });
  } catch (error) {
    console.error("SEND OTP ERROR 👉", error.message);
    fail(res, 500, "Something went wrong. Please try again.");
  }
};

// POST /user/otp/verify   { phone, otp, purpose, name? }
export const VerifyOtp = async (req, res) => {
  try {
    const purpose = req.body.purpose === "register" ? "register" : "login";
    const phone = toWhatsAppNumber(req.body.phone);
    const code = String(req.body.otp || "").replace(/\D/g, "");
    if (!phone) return fail(res, 400, "Enter a valid 10-digit mobile number");
    if (code.length !== OTP_LENGTH) return fail(res, 400, `Enter the ${OTP_LENGTH}-digit code`);

    const rec = await Otp.findOne({ phone, purpose });
    if (!rec || !rec.hash || rec.codeExpiresAt.getTime() < Date.now()) {
      return fail(res, 400, "That code has expired. Please ask for a new one.", { code: "OTP_EXPIRED" });
    }
    if (rec.attempts >= MAX_TRIES) {
      return fail(res, 429, "Too many wrong attempts. Please ask for a new code.", { code: "OTP_LOCKED" });
    }

    if (!codeMatches(phone, code, rec.hash)) {
      rec.attempts += 1;
      await rec.save();
      const left = MAX_TRIES - rec.attempts;
      return fail(
        res, 401,
        left > 0 ? `That code isn't right. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many wrong attempts. Please ask for a new code.",
        { code: left > 0 ? "OTP_WRONG" : "OTP_LOCKED" }
      );
    }

    // a code works once
    rec.hash = "";
    rec.codeExpiresAt = new Date(0);
    await rec.save();

    await completeAuth(res, phone, purpose, rec.name || req.body.name);
  } catch (error) {
    if (error?.code === 11000) return fail(res, 409, "This mobile number is already registered. Please sign in.", { code: "ALREADY_REGISTERED" });
    console.error("VERIFY OTP ERROR 👉", error.message);
    fail(res, 500, "Something went wrong. Please try again.");
  }
};

// ── MSG91 widget flow ──

// GET /user/otp/config → the public widget settings, or { enabled: false }
export const OtpConfig = (req, res) => {
  const widget = widgetConfig();
  res.status(200).json(widget ? { enabled: true, ...widget } : { enabled: false });
};

// POST /user/otp/precheck   { phone, purpose, name? }   (call before the widget sends its code)
export const PrecheckOtp = async (req, res) => {
  try {
    const purpose = req.body.purpose === "register" ? "register" : "login";
    const phone = toWhatsAppNumber(req.body.phone);
    if (!phone) return fail(res, 400, "Enter a valid 10-digit mobile number");
    const checked = await precheck(phone, purpose, req.body.name);
    if (checked.error) return fail(res, checked.error.status, checked.error.message, checked.error.extra);
    res.status(200).json({ success: true, phone: maskPhone(phone) });
  } catch (error) {
    console.error("PRECHECK OTP ERROR 👉", error.message);
    fail(res, 500, "Something went wrong. Please try again.");
  }
};

// POST /user/otp/widget-verify   { phone, token, purpose, name? }   (token = what the widget returned after the code was right)
export const VerifyWidgetOtp = async (req, res) => {
  try {
    const purpose = req.body.purpose === "register" ? "register" : "login";
    const phone = toWhatsAppNumber(req.body.phone);
    const token = String(req.body.token || "").trim();
    if (!phone) return fail(res, 400, "Enter a valid 10-digit mobile number");
    if (!token) return fail(res, 400, "Verification token is missing");
    if (!widgetConfig()) return fail(res, 501, "Mobile OTP isn't set up on this server yet.", { code: "OTP_NOT_CONFIGURED" });

    const checked = await precheck(phone, purpose, req.body.name);
    if (checked.error) return fail(res, checked.error.status, checked.error.message, checked.error.extra);

    const v = await verifyWidgetToken(token);
    if (!v.ok) return fail(res, 401, "We couldn't confirm that code. Please try again.", { code: "OTP_WRONG" });

    await completeAuth(res, phone, purpose, checked.name);
  } catch (error) {
    if (error?.code === 11000) return fail(res, 409, "This mobile number is already registered. Please sign in.", { code: "ALREADY_REGISTERED" });
    console.error("VERIFY WIDGET OTP ERROR 👉", error.message);
    fail(res, 500, "Something went wrong. Please try again.");
  }
};

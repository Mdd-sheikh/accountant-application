import cloudinary from "../config/cloudary.js";
import mongoose from "mongoose";
import bcrypt from 'bcrypt'
import { UserRegister } from "../models/User.js";
import jwt from "jsonwebtoken";
import validator from 'validator'
import crypto from "crypto";
import { mailConfigured, sendMail } from "../utils/mailer.js";
import { siteOrigin } from "../utils/origin.js";
import { signUserToken } from "../utils/session.js";
import { attachReferral } from "../utils/partnerProgram.js";





export const Registration = async (req, res) => {
    try {
        const { name, email, password, companyName, gstNumber, ref } = req.body;

        // Email validation
        if (!validator.isEmail(email)) {
            return res.status(400).json({
                message: "Invalid email address",
                success: false
            });
        }

        // Password strength
        if (password.length < 10) {
            return res.status(400).json({
                message: "Password must be at least 10 characters",
                success: false
            });
        }

        // Existing user
        const exists = await UserRegister.findOne({ email: email.toLowerCase() });
        if (exists) {
            return res.status(409).json({
                message: "Email already registered",
                success: false
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // which partner (if any) brought this person; decided once, now, and never changed later
        const referral = await attachReferral(ref, { email });

        // Create user
        const newUser = await UserRegister.create({
            name,
            email: email.toLowerCase(),
            password: hashedPassword,
            companyName,
            gstNumber,
            ...referral
        });

        // Token
        const token = signUserToken(newUser, "1d");

        res.status(201).json({
            message: "User registered successfully",
            success: true,
            token,
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
            success: false
        });
    }
};
// for login user

export const Login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await UserRegister.findOne({
            email: String(email || "").toLowerCase()
        });

        if (user && user.active === false) {
            return res.status(403).json({
                message: "Your access has been switched off by the account owner",
                success: false
            });
        }

        if (!user) {
            return res.status(404).json({
                message: "Email not registered",
                success: false
            });
        }

        if (!user.password) {
            return res.status(401).json({
                message: "This account has no password. Sign in with Google or your mobile number instead.",
                success: false
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({
                message: "Incorrect password",
                success: false
            });
        }

        const token = signUserToken(user, "7h");

        res.status(200).json({
            message: "Login successful",
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.ownerId ? user.role : "owner"
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed",
            success: false
        });
    }
};


// get all data 

export const GetUser = async (req, res) => {
    try {

        // the person logged in (for a team member that is not the account owner)
        const user = await UserRegister.findById(req.actor?._id || req.userId).select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found",
                success: false
            });
        }

        const data = user.toObject();
        data.role = req.role || "owner";
        if (user.ownerId) data.workspace = req.user.name;     // whose books they work in

        res.status(200).json({
            message: "User fetched successfully",
            success: true,
            data
        });

    } catch (error) {
        res.status(500).json({
            message: "Something went wrong",
            success: false
        });
    }
};





// update own name
export const UpdateProfile = async (req, res) => {
    try {
        const name = String(req.body.name || "").trim();
        if (!name) return res.status(400).json({ success: false, message: "Enter your name" });
        if (name.length > 80) return res.status(400).json({ success: false, message: "Name is too long" });

        const user = await UserRegister.findByIdAndUpdate(req.actor._id, { name }, { new: true }).select("-password");
        res.status(200).json({ success: true, message: "Profile updated", data: user });
    } catch (error) {
        res.status(500).json({ success: false, message: "Something went wrong" });
    }
};

// set own profile picture (the file is already uploaded by multer-storage-cloudinary)
export const UpdateAvatar = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ success: false, message: "Choose an image first" });
        const user = await UserRegister.findById(req.actor._id).select("+avatarId");
        const oldId = user.avatarId;
        user.avatar = req.file.path || req.file.location || "";
        user.avatarId = req.file.filename || req.file.public_id || "";
        await user.save();
        if (oldId) cloudinary.uploader.destroy(oldId).catch(() => {});
        res.status(200).json({ success: true, message: "Profile picture updated", data: { avatar: user.avatar } });
    } catch (error) {
        console.error("AVATAR ERROR 👉", error.message);
        res.status(500).json({ success: false, message: "Could not save the picture" });
    }
};

export const RemoveAvatar = async (req, res) => {
    try {
        const user = await UserRegister.findById(req.actor._id).select("+avatarId");
        const oldId = user.avatarId;
        user.avatar = "";
        user.avatarId = undefined;
        await user.save();
        if (oldId) cloudinary.uploader.destroy(oldId).catch(() => {});
        res.status(200).json({ success: true, message: "Profile picture removed", data: { avatar: "" } });
    } catch (error) {
        res.status(500).json({ success: false, message: "Something went wrong" });
    }
};

// sign every OTHER device out (this one stays signed in with a fresh token)
export const LogoutOthers = async (req, res) => {
    try {
        const user = await UserRegister.findByIdAndUpdate(req.actor._id, { $inc: { tokenVersion: 1 } }, { new: true }).select("tokenVersion");
        if (!user) return res.status(404).json({ success: false, message: "Account not found" });
        res.status(200).json({ success: true, message: "All your other devices were signed out.", token: signUserToken(user, "7h") });
    } catch (error) {
        res.status(500).json({ success: false, message: "Something went wrong" });
    }
};

// change own password
export const ChangePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (String(newPassword || "").length < 10) {
            return res.status(400).json({ success: false, message: "The new password must be at least 10 characters" });
        }

        const user = await UserRegister.findById(req.actor._id);
        // accounts created with a mobile OTP have no password yet, so they can simply set one
        const ok = !user.password || await bcrypt.compare(String(currentPassword || ""), user.password);
        if (!ok) return res.status(401).json({ success: false, message: "Your current password is not correct" });

        user.password = await bcrypt.hash(newPassword, 10);
        user.tokenVersion = (user.tokenVersion || 0) + 1;      // every older sign-in stops working
        await user.save();
        res.status(200).json({ success: true, message: "Password changed. Your other devices were signed out.", token: signUserToken(user, "7h") });
    } catch (error) {
        res.status(500).json({ success: false, message: "Something went wrong" });
    }
};


const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");

// ask for a reset link (always answers the same, so it cannot be used to find out who has an account)
export const ForgotPassword = async (req, res) => {
    const generic = { success: true, message: "If that email is registered, a reset link is on its way. It works for one hour." };
    try {
        if (!mailConfigured()) {
            return res.status(501).json({ success: false, message: "Password reset by email isn't set up on this server yet. Please ask the account owner to reset your password." });
        }

        const email = String(req.body.email || "").toLowerCase().trim();
        if (!validator.isEmail(email)) return res.status(200).json(generic);

        const user = await UserRegister.findOne({ email });
        if (user && user.active !== false) {
            const token = crypto.randomBytes(32).toString("hex");
            user.resetTokenHash = sha(token);
            user.resetExpires = new Date(Date.now() + 60 * 60 * 1000);
            await user.save();

            const origin = siteOrigin(req.body.baseUrl);
            if (origin) {
                const link = `${origin}/reset-password/${token}`;
                await sendMail({
                    to: user.email,
                    subject: "Reset your Bookwise password",
                    text: `Hello ${user.name},\n\nUse this link to choose a new password (valid for one hour):\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
                    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#111936;line-height:1.6">
                      <p>Hello ${String(user.name).replace(/</g, "&lt;")},</p>
                      <p>Use the button below to choose a new password. The link works for one hour.</p>
                      <p><a href="${link}" style="background:#2a6ef5;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block">Reset password</a></p>
                      <p style="color:#6b7390;font-size:13px">If you did not ask for this, you can ignore this email — your password stays the same.</p></div>`,
                });
            }
        }
        res.status(200).json(generic);
    } catch (error) {
        console.error("FORGOT PASSWORD ERROR 👉", error.message);
        res.status(200).json(generic);
    }
};

// set a new password using the emailed token
export const ResetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;
        if (!/^[a-f0-9]{64}$/.test(String(token || ""))) {
            return res.status(400).json({ success: false, message: "This reset link is not valid." });
        }
        if (String(newPassword || "").length < 10) {
            return res.status(400).json({ success: false, message: "The new password must be at least 10 characters." });
        }

        const user = await UserRegister.findOne({ resetTokenHash: sha(token), resetExpires: { $gt: new Date() } }).select("+resetTokenHash +resetExpires");
        if (!user) {
            return res.status(400).json({ success: false, message: "This reset link has expired or was already used. Please ask for a new one." });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        user.tokenVersion = (user.tokenVersion || 0) + 1;      // whoever had the old password is signed out everywhere
        user.resetTokenHash = undefined;
        user.resetExpires = undefined;
        await user.save();
        res.status(200).json({ success: true, message: "Password changed. You can log in now." });
    } catch (error) {
        res.status(500).json({ success: false, message: "Something went wrong" });
    }
};

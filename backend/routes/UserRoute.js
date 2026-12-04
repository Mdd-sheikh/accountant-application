import express from 'express'
import { GetUser, Login, Registration, UpdateProfile, ChangePassword, UpdateAvatar, RemoveAvatar, ForgotPassword, ResetPassword, LogoutOthers } from '../controller/User.js'
import { linkStatus, createLink, revokeLink } from '../controller/accountant.js'
import { createDemo, removeDemo } from '../controller/demo.js'
import { GoogleLogin, GoogleConfig } from '../controller/googleAuth.js'
import auth from '../middleware/auth.js';
import multer from 'multer';
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from '../config/cloudary.js';
import rateLimit from '../middleware/rateLimit.js';



const avatarUpload = multer({
    storage: new CloudinaryStorage({
        cloudinary,
        params: { folder: "avatars", allowed_formats: ["jpg", "jpeg", "png", "webp"], transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }] },
    }),
    limits: { fileSize: 2 * 1024 * 1024 },
});

const router = express.Router()

router.post("/register", Registration);
router.post("/login", Login)

// "Continue with Google" (the app asks /google/config whether to show the button)
router.get("/google/config", GoogleConfig)
router.post("/google", rateLimit({ windowMs: 60 * 60 * 1000, max: 60 }), GoogleLogin)

router.get("/profile", auth, GetUser)
router.put("/profile", auth, UpdateProfile)
router.put("/password", auth, ChangePassword)
router.post("/logout-others", auth, rateLimit({ windowMs: 60 * 60 * 1000, max: 20 }), LogoutOthers)
router.post("/demo", auth, rateLimit({ windowMs: 60 * 60 * 1000, max: 10 }), createDemo)
router.delete("/demo", auth, removeDemo)
router.get("/accountant-link", auth, linkStatus)
router.post("/accountant-link", auth, rateLimit({ windowMs: 60 * 60 * 1000, max: 10 }), createLink)
router.delete("/accountant-link", auth, revokeLink)
router.put("/avatar", auth, (req, res, next) => avatarUpload.single("avatar")(req, res, (err) => {
    if (err) {
        console.error("AVATAR UPLOAD ERROR 👉", err.code || err.http_code || "", err.message || err);
        const msg = err.code === "LIMIT_FILE_SIZE" ? "Image must be under 2 MB"
            : /format|allowed/i.test(String(err.message)) ? "Use a PNG, JPG or WEBP image"
            : `Could not upload the picture: ${err.message || "storage error"}`;
        return res.status(err.code === "LIMIT_FILE_SIZE" || /format|allowed/i.test(String(err.message)) ? 400 : 502).json({ success: false, message: msg });
    }
    next();
}), UpdateAvatar)
router.delete("/avatar", auth, RemoveAvatar)

// password reset by email (limited so it cannot be used to spam inboxes)
router.post("/forgot", rateLimit({ windowMs: 60 * 60 * 1000, max: 8 }), ForgotPassword)
router.post("/reset", rateLimit({ windowMs: 60 * 60 * 1000, max: 20 }), ResetPassword)


export default router;

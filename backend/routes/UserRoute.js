import express from 'express'
import { GetUser, Login, Registration, UpdateProfile, ChangePassword, ForgotPassword, ResetPassword } from '../controller/User.js'
import { SendOtp, VerifyOtp, OtpConfig, PrecheckOtp, VerifyWidgetOtp } from '../controller/otpAuth.js'
import { GoogleLogin, GoogleConfig } from '../controller/googleAuth.js'
import auth from '../middleware/auth.js';
import rateLimit from '../middleware/rateLimit.js';



const router = express.Router()

router.post("/register", Registration);
router.post("/login", Login)

// "Continue with Google" (the app asks /google/config whether to show the button)
router.get("/google/config", GoogleConfig)
router.post("/google", rateLimit({ windowMs: 60 * 60 * 1000, max: 60 }), GoogleLogin)

// sign in / register with a mobile number and a one-time code (limited so it cannot be used to spam phones)
router.post("/otp/send", rateLimit({ windowMs: 60 * 60 * 1000, max: 12 }), SendOtp)
router.get("/otp/config", OtpConfig)
router.post("/otp/precheck", rateLimit({ windowMs: 60 * 60 * 1000, max: 30 }), PrecheckOtp)
router.post("/otp/widget-verify", rateLimit({ windowMs: 60 * 60 * 1000, max: 40 }), VerifyWidgetOtp)
router.post("/otp/verify", rateLimit({ windowMs: 60 * 60 * 1000, max: 40 }), VerifyOtp)
router.get("/profile", auth, GetUser)
router.put("/profile", auth, UpdateProfile)
router.put("/password", auth, ChangePassword)

// password reset by email (limited so it cannot be used to spam inboxes)
router.post("/forgot", rateLimit({ windowMs: 60 * 60 * 1000, max: 8 }), ForgotPassword)
router.post("/reset", rateLimit({ windowMs: 60 * 60 * 1000, max: 20 }), ResetPassword)


export default router;

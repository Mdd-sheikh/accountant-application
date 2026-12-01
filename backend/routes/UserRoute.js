import express from 'express'
import { GetUser, Login, Registration, UpdateProfile, ChangePassword, ForgotPassword, ResetPassword } from '../controller/User.js'
import auth from '../middleware/auth.js';
import rateLimit from '../middleware/rateLimit.js';



const router = express.Router()

router.post("/register", Registration);
router.post("/login", Login)
router.get("/profile", auth, GetUser)
router.put("/profile", auth, UpdateProfile)
router.put("/password", auth, ChangePassword)

// password reset by email (limited so it cannot be used to spam inboxes)
router.post("/forgot", rateLimit({ windowMs: 60 * 60 * 1000, max: 8 }), ForgotPassword)
router.post("/reset", rateLimit({ windowMs: 60 * 60 * 1000, max: 20 }), ResetPassword)


export default router;

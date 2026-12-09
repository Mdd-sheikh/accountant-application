import express from "express";
import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "../config/cloudary.js";
import rateLimit from "../middleware/rateLimit.js";
import adminAuth from "../middleware/adminAuth.js";
import { getOverview, getRevenue, getUsage } from "../controller/adminMetrics.js";
import {
  adminLogin, adminMe, listUsers, getUser, setUserPlan, setUserSuspended, updateUserProfile,
  listSubscriptions, listPayments, listActivity, listAudit, getPlanSettings, savePlanSettings, resetPlans,
  getAnnouncement, saveAnnouncement, systemStatus, reloadSettings,
} from "../controller/adminData.js";
import { listCoupons, createCoupon, updateCoupon, deleteCoupon } from "../controller/adminCoupons.js";
import { getWinbackInfo, saveWinbackSettings, testWinback, sendWinbackNow } from "../controller/adminWinback.js";
import {
  partnerSummary, listPartners, getPartner, approvePartner, rejectPartner, suspendPartner, unsuspendPartner, setPartnerRate,
  reverseCommission, listPayouts, markPayoutPaid, rejectPayout, getProgramSettings, saveProgramSettings,
} from "../controller/adminPartners.js";
import { adminListPosts, adminGetPost, adminSavePost, adminDeletePost, adminUploadImage } from "../controller/blog.js";

const router = express.Router();

// images for blog articles
const upload = multer({
  storage: new CloudinaryStorage({ cloudinary, params: { folder: "blog", allowed_formats: ["jpg", "jpeg", "png", "webp"] } }),
  limits: { fileSize: 4 * 1024 * 1024 },
});

// sign in: 10 tries per 15 minutes per address
router.post("/login", rateLimit({ windowMs: 15 * 60 * 1000, max: 10 }), adminLogin);

// everything below needs the admin token
router.use(adminAuth);
router.get("/me", adminMe);

router.get("/overview", getOverview);
router.get("/revenue", getRevenue);
router.get("/usage", getUsage);

router.get("/users", listUsers);
router.get("/users/:id", getUser);
router.put("/users/:id/plan", setUserPlan);
router.put("/users/:id/suspend", setUserSuspended);
router.put("/users/:id/profile", updateUserProfile);

router.get("/subscriptions", listSubscriptions);
router.get("/payments", listPayments);
router.get("/activity", listActivity);
router.get("/audit", listAudit);

router.get("/plans", getPlanSettings);
router.put("/plans", savePlanSettings);
router.post("/plans/reset", resetPlans);

router.get("/coupons", listCoupons);
router.post("/coupons", createCoupon);
router.put("/coupons/:id", updateCoupon);
router.delete("/coupons/:id", deleteCoupon);

// referral partners: approvals, commissions and payouts
router.get("/partners/summary", partnerSummary);
router.get("/partners", listPartners);
router.get("/partners/:id", getPartner);
router.put("/partners/:id/approve", approvePartner);
router.put("/partners/:id/reject", rejectPartner);
router.put("/partners/:id/suspend", suspendPartner);
router.put("/partners/:id/unsuspend", unsuspendPartner);
router.put("/partners/:id/rate", setPartnerRate);
router.put("/partner-commissions/:id/reverse", reverseCommission);
router.get("/partner-payouts", listPayouts);
router.put("/partner-payouts/:id/paid", markPayoutPaid);
router.put("/partner-payouts/:id/reject", rejectPayout);
router.get("/partner-settings", getProgramSettings);
router.put("/partner-settings", saveProgramSettings);

router.get("/winback", getWinbackInfo);
router.put("/winback", saveWinbackSettings);
router.post("/winback/test", rateLimit({ max: 10 }), testWinback);
router.post("/winback/send", rateLimit({ max: 10 }), sendWinbackNow);
router.get("/announcement", getAnnouncement);
router.put("/announcement", saveAnnouncement);

router.get("/posts", adminListPosts);
router.get("/posts/:id", adminGetPost);
router.post("/posts", adminSavePost);
router.put("/posts/:id", adminSavePost);
router.delete("/posts/:id", adminDeletePost);
router.post("/upload", (req, res, next) => upload.single("image")(req, res, (err) => {
  if (err) return res.status(400).json({ success: false, message: err.code === "LIMIT_FILE_SIZE" ? "Image must be under 4 MB" : "Use a PNG, JPG or WEBP image" });
  next();
}), adminUploadImage);

router.get("/system", systemStatus);
router.post("/reload", reloadSettings);

export default router;

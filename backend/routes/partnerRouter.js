import express from "express";
import rateLimit from "../middleware/rateLimit.js";
import partnerAuth, { requireApproved } from "../middleware/partnerAuth.js";
import { programInfo, trackClick, register, login, forgot, reset, me, dashboard, saveBank, requestPayout } from "../controller/partner.js";

const router = express.Router();
const hour = (max) => rateLimit({ windowMs: 60 * 60 * 1000, max });

// public
router.get("/program", programInfo);
router.post("/click", hour(120), trackClick);
router.post("/register", hour(10), register);
router.post("/login", rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }), login);
router.post("/forgot", hour(8), forgot);
router.post("/reset", hour(20), reset);

// signed-in partners
router.get("/me", partnerAuth, me);
router.get("/dashboard", partnerAuth, dashboard);
router.put("/bank", partnerAuth, requireApproved, hour(20), saveBank);
router.post("/payout", partnerAuth, requireApproved, hour(10), requestPayout);

export default router;

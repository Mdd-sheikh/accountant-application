import express from 'express'
import auth, { requireRole } from '../middleware/auth.js'
import rateLimit from '../middleware/rateLimit.js'
import { listPlans, getStatus, getHistory, createCheckout, verifyPayment, checkCouponCode, webhook, checkPayments } from '../controller/billing.js'

const billingRouter = express.Router()

billingRouter.get("/plans", listPlans);                                   // public
billingRouter.post("/webhook", webhook);                                  // Razorpay -> us (signature checked)

billingRouter.get("/status", auth, getStatus);
billingRouter.get("/history", auth, requireRole("owner", "admin"), getHistory);
billingRouter.get("/check", auth, requireRole("owner"), rateLimit({ windowMs: 60_000, max: 10 }), checkPayments);

// only the account owner can buy a plan
billingRouter.post("/order", auth, requireRole("owner"), rateLimit({ windowMs: 60_000, max: 10 }), createCheckout);
billingRouter.post("/coupon", auth, requireRole("owner"), rateLimit({ windowMs: 60_000, max: 20 }), checkCouponCode);
billingRouter.post("/verify", auth, requireRole("owner"), rateLimit({ windowMs: 60_000, max: 20 }), verifyPayment);

export default billingRouter;

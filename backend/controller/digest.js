import { UserRegister } from "../models/User.js";
import { buildDigest } from "../utils/digest.js";
import { mailConfigured } from "../utils/mailer.js";
import { PlanError, assertFeature, sendPlanError } from "../utils/plans.js";

// GET /dashboard/digest → today's summary, and whether the morning email is on
export const getDigest = async (req, res) => {
  try {
    await assertFeature(req.user._id, "digest");
    const d = await buildDigest(req.user._id, { name: req.user.name });
    res.status(200).json({ success: true, text: d.text, data: d.data, email: !!req.user.digestEmail, mailReady: mailConfigured() });
  } catch (error) {
    if (error instanceof PlanError) return sendPlanError(res, error);
    console.error("DIGEST ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Could not build the summary" });
  }
};

// PUT /dashboard/digest   { email: true|false }   (only the account owner)
export const setDigest = async (req, res) => {
  try {
    if (req.body.email) await assertFeature(req.user._id, "digest");
    if (req.actor?.ownerId) return res.status(403).json({ success: false, message: "Only the account owner can change this" });
    if (req.body.email && !req.user.email) return res.status(400).json({ success: false, message: "Add an email address to your account first" });
    await UserRegister.updateOne({ _id: req.user._id }, { digestEmail: req.body.email === true });
    res.status(200).json({ success: true, email: req.body.email === true });
  } catch (error) {
    if (error instanceof PlanError) return sendPlanError(res, error);
    res.status(500).json({ success: false, message: "Something went wrong" });
  }
};

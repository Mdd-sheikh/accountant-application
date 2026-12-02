import Activity from "../models/activity.js";
import { PlanError, assertFeature, sendPlanError } from "../utils/plans.js";

export const listActivity = async (req, res) => {
  try {
    await assertFeature(req.user._id, "activity");
    const limit = Math.min(100, Math.max(10, Number(req.query.limit) || 50));
    const page = Math.max(1, Number(req.query.page) || 1);
    const filter = { userId: req.user._id };
    const [items, total] = await Promise.all([
      Activity.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Activity.countDocuments(filter),
    ]);
    res.status(200).json({ success: true, items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) {
    if (error instanceof PlanError) return sendPlanError(res, error);
    res.status(500).json({ success: false, message: error.message });
  }
};

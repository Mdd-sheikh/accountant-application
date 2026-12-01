// Plan-expiry reminders: email (and WhatsApp when set up) shortly before a paid plan ends,
// and once more just after it has ended. Each stage is sent once per billing period —
// renewing changes the period end, so the next period gets its own reminders.

import Subscription from "../models/subscription.js";
import { UserRegister } from "../models/User.js";
import { mailConfigured } from "./mailer.js";
import { whatsappExpiryConfigured } from "./whatsapp.js";
import { notifySubscriptionExpiry } from "./subscriptionNotify.js";

const DAY = 86400000;

/** Which reminder is due for a plan ending at `end`? */
export const stageFor = (end, now = new Date()) => {
  const ms = new Date(end) - now;
  if (ms > 7 * DAY) return null;
  if (ms > DAY) return { key: "remind7For", name: "soon", daysLeft: Math.ceil(ms / DAY) };
  if (ms > 0) return { key: "remind1For", name: "tomorrow", daysLeft: 1 };
  if (ms > -3 * DAY) return { key: "remindExpiredFor", name: "expired", daysLeft: 0 };
  return null;
};

// sending a later stage also marks the earlier ones, so nobody gets "7 days left" after "1 day left"
const MARKS = {
  remind7For: ["remind7For"],
  remind1For: ["remind7For", "remind1For"],
  remindExpiredFor: ["remind7For", "remind1For", "remindExpiredFor"],
};

/** Returns how many subscriptions were reminded. */
export const runExpiryReminders = async () => {
  if (!mailConfigured() && !whatsappExpiryConfigured()) return 0;

  const now = new Date();
  const subs = await Subscription.find({
    plan: { $ne: "free" },
    currentPeriodEnd: { $gt: new Date(now - 3 * DAY), $lte: new Date(+now + 7 * DAY) },
  }).limit(500);

  let sent = 0;
  for (const sub of subs) {
    const stage = stageFor(sub.currentPeriodEnd, now);
    if (!stage) continue;
    const end = sub.currentPeriodEnd;
    if (sub[stage.key] && +sub[stage.key] === +end) continue;          // already sent for this period

    // claim first, so two server instances never send the same reminder twice
    const set = Object.fromEntries(MARKS[stage.key].map((k) => [k, end]));
    const claim = await Subscription.updateOne({ _id: sub._id, currentPeriodEnd: end, [stage.key]: { $ne: end } }, { $set: set });
    if (!claim.modifiedCount) continue;

    let result = { email: "failed", whatsapp: "failed" };
    try {
      const user = await UserRegister.findById(sub.userId).select("name email");
      if (user) result = await notifySubscriptionExpiry({ user, sub, stage });
    } catch (err) {
      console.error("EXPIRY REMINDER ERROR 👉", err.message);
    }

    if (result.email === "sent" || result.whatsapp === "sent") sent += 1;
    else await Subscription.updateOne({ _id: sub._id }, { $unset: Object.fromEntries(MARKS[stage.key].map((k) => [k, ""])) });   // nothing went out: try again next tick
  }
  return sent;
};

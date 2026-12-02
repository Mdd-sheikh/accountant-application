// Automatic payment reminders by email.
// Each company chooses (Company page → Payment reminders): on/off, a heads-up some days BEFORE the due date,
// a nudge ON the due date, and after it: how many days late to start, how often to repeat, and the maximum.

import invoice from "../models/invoice.js";
import companymodel from "../models/company.js";
import { sendInvoiceEmail } from "../controller/email.js";
import { mailConfigured } from "./mailer.js";
import { balanceOf } from "./invoiceStatus.js";
import { hasAdvanced } from "./plans.js";

const DAY = 86400000;
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const niceDate = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

/** Whole calendar days from today until the due date (0 = today, negative = late). */
export const daysUntilDue = (dueDate, now = new Date()) => Math.round((startOfDay(dueDate) - startOfDay(now)) / DAY);

/** Returns how many reminders were sent. */
export const runReminders = async () => {
  if (!mailConfigured()) return 0;

  const now = new Date();
  const open = await invoice.find({
    status: { $ne: "cancelled" },
    dueDate: { $lte: new Date(now.getTime() + 8 * DAY) },       // overdue, due today, or due within the next week
    $expr: { $lt: ["$paidAmount", "$totalAmount"] },
    "customer.customerEmail": { $exists: true, $ne: "" },
    remindersSent: { $lt: 10 },
  }).limit(300);

  const settings = new Map();        // companyId -> settings (one lookup per company)
  const allowed = new Map();         // userId -> does the plan include automatic reminders
  let sent = 0;

  for (const inv of open) {
    const key = String(inv.company?.companyId || "");
    if (!key) continue;
    if (!settings.has(key)) {
      settings.set(key, await companymodel.findOne({ _id: key, userId: inv.userId }).select("remindersEnabled reminderAfterDays reminderEveryDays reminderMax reminderBeforeDays reminderOnDue"));
    }
    const s = settings.get(key);
    if (!s?.remindersEnabled) continue;
    const who = String(inv.userId);
    if (!allowed.has(who)) allowed.set(who, await hasAdvanced(inv.userId, "reminders"));
    if (!allowed.get(who)) continue;
    const balance = balanceOf(inv);
    if (balance <= 0) continue;

    const left = daysUntilDue(inv.dueDate, now);
    const number = inv.invoiceNumber;
    let message = "";
    let mark = null;                  // what to record on the invoice once the email went out

    if (left > 0) {
      // a heads-up before the due date (once)
      const before = s.reminderBeforeDays ?? 2;
      if (before > 0 && left <= before && !inv.preDueReminderAt) {
        message = `Just a heads-up: invoice ${number} (balance ${inr(balance)}) is due in ${left} day${left === 1 ? "" : "s"}, on ${niceDate(inv.dueDate)}. The invoice is attached for your reference.`;
        mark = () => { inv.preDueReminderAt = now; };
      }
    } else if (left === 0) {
      // on the due date (once)
      if ((s.reminderOnDue ?? true) && !inv.dueDayReminderAt) {
        message = `A gentle reminder that invoice ${number} (balance ${inr(balance)}) is due today. The invoice is attached for your reference.`;
        mark = () => { inv.dueDayReminderAt = now; };
      }
    } else {
      // after the due date: first reminder, then every N days, up to the maximum
      const count = inv.remindersSent || 0;
      if (count < (s.reminderMax ?? 3)) {
        const daysLate = -left;
        const first = count === 0 && daysLate >= (s.reminderAfterDays ?? 1);
        const repeat = count > 0 && inv.lastReminderAt && now - inv.lastReminderAt >= (s.reminderEveryDays ?? 7) * DAY;
        if (first || repeat) mark = () => { inv.remindersSent = count + 1; inv.lastReminderAt = now; };
      }
    }
    if (!mark) continue;

    try {
      await sendInvoiceEmail({ userId: inv.userId, doc: inv, kind: "invoice", to: inv.customer.customerEmail, template: "reminder", message: message || undefined });
      mark();
      await inv.save();
      sent += 1;
    } catch (err) {
      console.error("reminder failed for", inv.invoiceNumber, err.message);
    }
  }
  return sent;
};

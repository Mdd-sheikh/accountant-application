// Automatic overdue-payment reminders by email.
// Each company chooses (Company page → Payment reminders): on/off, how many days
// after the due date to start, how often to repeat, and how many to send at most.

import invoice from "../models/invoice.js";
import companymodel from "../models/company.js";
import { sendInvoiceEmail } from "../controller/email.js";
import { mailConfigured } from "./mailer.js";
import { balanceOf } from "./invoiceStatus.js";

const DAY = 86400000;

/** Returns how many reminders were sent. */
export const runReminders = async () => {
  if (!mailConfigured()) return 0;

  const now = new Date();
  const overdue = await invoice.find({
    status: { $ne: "cancelled" },
    dueDate: { $lte: now },
    $expr: { $lt: ["$paidAmount", "$totalAmount"] },
    "customer.customerEmail": { $exists: true, $ne: "" },
    remindersSent: { $lt: 10 },
  }).limit(200);

  const settings = new Map();        // companyId -> settings (one lookup per company)
  let sent = 0;

  for (const inv of overdue) {
    const key = String(inv.company?.companyId || "");
    if (!key) continue;
    if (!settings.has(key)) {
      settings.set(key, await companymodel.findOne({ _id: key, userId: inv.userId }).select("remindersEnabled reminderAfterDays reminderEveryDays reminderMax"));
    }
    const s = settings.get(key);
    if (!s?.remindersEnabled) continue;
    if (balanceOf(inv) <= 0) continue;

    const count = inv.remindersSent || 0;
    if (count >= (s.reminderMax ?? 3)) continue;

    const daysLate = Math.floor((now - inv.dueDate) / DAY);
    const first = count === 0 && daysLate >= (s.reminderAfterDays ?? 1);
    const repeat = count > 0 && inv.lastReminderAt && now - inv.lastReminderAt >= (s.reminderEveryDays ?? 7) * DAY;
    if (!first && !repeat) continue;

    try {
      await sendInvoiceEmail({ userId: inv.userId, doc: inv, kind: "invoice", to: inv.customer.customerEmail, template: "reminder" });
      inv.remindersSent = count + 1;
      inv.lastReminderAt = now;
      await inv.save();
      sent += 1;
    } catch (err) {
      console.error("reminder failed for", inv.invoiceNumber, err.message);
    }
  }
  return sent;
};

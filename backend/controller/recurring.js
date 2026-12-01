import mongoose from "mongoose";
import Recurring from "../models/recurring.js";
import invoice from "../models/invoice.js";
import { issueInvoice } from "./invoice.js";
import { nextRunAfter } from "../utils/recurrence.js";
import { sendInvoiceEmail } from "./email.js";
import { mailConfigured } from "../utils/mailer.js";

const isValidId = (id) => mongoose.isValidObjectId(id);
const fail = (res, code, message) => res.status(code).json({ success: false, message });

const MAX_CATCH_UP = 3;     // never flood a customer if the server was off for months

/**
 * Issue every invoice that is due for one schedule. Safe to call from several
 * places at once: each run is "claimed" by atomically moving nextRunDate first.
 */
export const runSchedule = async (schedule, { now = new Date(), force = false } = {}) => {
  const created = [];
  let current = schedule;

  for (let i = 0; i < (force ? 1 : MAX_CATCH_UP); i++) {
    if (!current || !current.active) break;
    if (!force && current.nextRunDate > now) break;

    const runDate = current.nextRunDate;
    const next = nextRunAfter(runDate, current.frequency);
    const finished = current.endDate && next > current.endDate;

    // claim this run; if another process already took it, stop quietly
    const claimed = await Recurring.findOneAndUpdate(
      { _id: current._id, active: true, nextRunDate: runDate },
      { $set: { nextRunDate: next, active: !finished } },
      { new: false }
    );
    if (!claimed) break;

    try {
      const date = force ? now : runDate;
      const due = new Date(date.getTime() + (current.dueDays || 0) * 86400000);
      const { invoice: inv } = await issueInvoice(current.userId, {
        ...current.template,
        date, dueDate: due, recurringId: current._id,
      });

      await Recurring.updateOne({ _id: current._id }, {
        $set: { lastRunAt: date, lastInvoiceNumber: inv.invoiceNumber, lastError: "" },
        $inc: { generatedCount: 1 },
      });
      created.push(inv);

      // optional: email the customer straight away (needs SMTP on the server)
      if (current.emailCustomer && mailConfigured() && inv.customer?.customerEmail) {
        sendInvoiceEmail({ userId: current.userId, doc: inv, kind: "invoice", to: inv.customer.customerEmail }).catch(() => {});
      }
    } catch (err) {
      await Recurring.updateOne({ _id: current._id }, { $set: { lastError: String(err.message).slice(0, 200) } });
      break;
    }

    current = await Recurring.findById(current._id);
  }
  return created;
};

/** Called by the scheduler: run everything that is due, for every user. */
export const runAllDue = async () => {
  const due = await Recurring.find({ active: true, nextRunDate: { $lte: new Date() } }).limit(200);
  let total = 0;
  for (const s of due) total += (await runSchedule(s)).length;
  return total;
};

// ================= API =================
export const listRecurring = async (req, res) => {
  try {
    const items = await Recurring.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, recurring: items });
  } catch (error) { fail(res, 500, error.message); }
};

export const toggleRecurring = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const rec = await Recurring.findOne({ _id: req.params.id, userId: req.user._id });
    if (!rec) return fail(res, 404, "Schedule not found");

    rec.active = !rec.active;
    // resuming an old schedule must not fire a backlog of missed invoices
    if (rec.active && rec.nextRunDate < new Date()) {
      let next = rec.nextRunDate;
      while (next < new Date()) next = nextRunAfter(next, rec.frequency);
      rec.nextRunDate = next;
    }
    await rec.save();
    res.status(200).json({ success: true, recurring: rec });
  } catch (error) { fail(res, 500, error.message); }
};

export const runNow = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const rec = await Recurring.findOne({ _id: req.params.id, userId: req.user._id });
    if (!rec) return fail(res, 404, "Schedule not found");
    if (!rec.active) return fail(res, 400, "Resume the schedule first");

    const [inv] = await runSchedule(rec, { force: true });
    if (!inv) return fail(res, 500, rec.lastError || "Could not create the invoice");
    res.status(201).json({ success: true, invoiceNumber: inv.invoiceNumber, id: inv._id });
  } catch (error) { fail(res, 500, error.message); }
};

export const updateRecurring = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const rec = await Recurring.findOne({ _id: req.params.id, userId: req.user._id });
    if (!rec) return fail(res, 404, "Schedule not found");

    const { frequency, endDate, dueDays, emailCustomer, title, nextRunDate } = req.body;
    if (frequency && ["weekly", "monthly", "quarterly", "yearly"].includes(frequency)) rec.frequency = frequency;
    if (title !== undefined) rec.title = title;
    if (dueDays !== undefined) rec.dueDays = Math.min(365, Math.max(0, Number(dueDays) || 0));
    if (emailCustomer !== undefined) rec.emailCustomer = !!emailCustomer;
    if (endDate !== undefined) rec.endDate = endDate ? new Date(endDate) : undefined;
    if (nextRunDate) rec.nextRunDate = new Date(nextRunDate);
    await rec.save();
    res.status(200).json({ success: true, recurring: rec });
  } catch (error) { fail(res, 500, error.message); }
};

export const deleteRecurring = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid id");
    const rec = await Recurring.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!rec) return fail(res, 404, "Schedule not found");
    // invoices already issued stay; just detach them
    await invoice.updateMany({ recurringId: rec._id }, { $unset: { recurringId: "" } });
    res.status(200).json({ success: true, message: "Schedule deleted" });
  } catch (error) { fail(res, 500, error.message); }
};

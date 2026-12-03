// The "how is my business today" summary: money received and billed yesterday, what is outstanding and overdue,
// and what falls due today. Built from the invoices, so it is the same in the app, in email and on WhatsApp.

import invoice from "../models/invoice.js";
import { UserRegister } from "../models/User.js";
import { balanceOf, round2, toNum } from "./invoiceStatus.js";
import { mailConfigured, sendMail } from "./mailer.js";
import { hasAdvanced } from "./plans.js";

const IST = 330 * 60000;                          // India has no daylight saving: UTC+5:30 all year
const DAY = 86400000;
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

/** Midnight (India time) that starts the calendar day containing `t`, as a Date. */
export const istDayStart = (t = Date.now()) => new Date(Math.floor((t + IST) / DAY) * DAY - IST);
export const istHour = (t = Date.now()) => new Date(t + IST).getUTCHours();

export const buildDigest = async (userId, { name = "" } = {}) => {
  const today = istDayStart().getTime();
  const yesterday = today - DAY;
  const list = await invoice.find({ userId, status: { $ne: "cancelled" }, isDemo: { $ne: true } })
    .select("invoiceNumber customer date createdAt dueDate totalAmount paidAmount payments").lean();

  let received = 0, receivedCount = 0, billed = 0, billedCount = 0, outstanding = 0, openCount = 0;
  let overdueTotal = 0, overdueCount = 0, dueTodayTotal = 0, dueToday = 0;
  const late = [];

  for (const inv of list) {
    for (const p of inv.payments || []) {
      const t = new Date(p.date).getTime();
      if (t >= yesterday && t < today && p.method !== "Credit Note") { received += toNum(p.amount); receivedCount += 1; }
    }
    const made = new Date(inv.date || inv.createdAt).getTime();
    if (made >= yesterday && made < today) { billed += toNum(inv.totalAmount); billedCount += 1; }

    const bal = balanceOf(inv);
    if (bal <= 0) continue;
    outstanding += bal; openCount += 1;
    if (inv.dueDate) {
      const due = istDayStart(new Date(inv.dueDate).getTime()).getTime();
      if (due < today) { overdueTotal += bal; overdueCount += 1; late.push({ customer: inv.customer?.name || "Customer", balance: bal, days: Math.round((today - due) / DAY) }); }
      else if (due === today) { dueTodayTotal += bal; dueToday += 1; }
    }
  }
  late.sort((a, b) => b.balance - a.balance);

  const dayLabel = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  const lines = [
    `Good morning${name ? `, ${name.split(" ")[0]}` : ""}! Your Bookwisely summary for ${dayLabel}`,
    "",
    `💰 Received yesterday: ${inr(received)}${receivedCount ? ` (${receivedCount} payment${receivedCount === 1 ? "" : "s"})` : ""}`,
    `🧾 Billed yesterday: ${inr(billed)}${billedCount ? ` (${billedCount} invoice${billedCount === 1 ? "" : "s"})` : ""}`,
    `⏳ Still to collect: ${inr(outstanding)} across ${openCount} invoice${openCount === 1 ? "" : "s"}`,
  ];
  if (overdueCount) {
    lines.push(`⚠️ Overdue: ${inr(overdueTotal)} (${overdueCount} invoice${overdueCount === 1 ? "" : "s"})`);
    late.slice(0, 3).forEach((l) => lines.push(`   • ${l.customer}: ${inr(l.balance)}, ${l.days} day${l.days === 1 ? "" : "s"} late`));
  }
  if (dueToday) lines.push(`📅 Due today: ${dueToday} invoice${dueToday === 1 ? "" : "s"} (${inr(dueTodayTotal)})`);
  if (!overdueCount && !dueToday && openCount === 0) lines.push("✅ Nothing is overdue. You are all caught up.");

  return {
    text: lines.join("\n"),
    data: {
      received: round2(received), receivedCount, billed: round2(billed), billedCount,
      outstanding: round2(outstanding), openCount, overdueTotal: round2(overdueTotal), overdueCount,
      dueToday, dueTodayTotal: round2(dueTodayTotal),
    },
    empty: list.length === 0,
  };
};

const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Emails the summary to every owner who switched it on. Runs from the scheduler; sends at most once a day, after 8 am IST. */
export const runDigests = async () => {
  if (!mailConfigured() || istHour() < 8) return 0;
  const todayStart = istDayStart();
  const notToday = [{ lastDigestAt: { $exists: false } }, { lastDigestAt: { $lt: todayStart } }];
  const users = await UserRegister.find({
    digestEmail: true,
    ownerId: { $exists: false },
    email: { $exists: true, $ne: "" },
    $or: notToday,
  }).select("name email").limit(200);

  let sent = 0;
  for (const u of users) {
    try {
      if (!(await hasAdvanced(u._id, "digest"))) continue;           // the plan no longer includes it
      const d = await buildDigest(u._id, { name: u.name });
      // claim the day first so a slow send can never go out twice
      const claimed = await UserRegister.updateOne({ _id: u._id, $or: notToday }, { lastDigestAt: new Date() });
      if (!claimed.modifiedCount || d.empty) continue;
      await sendMail({
        to: u.email,
        subject: `Your Bookwisely summary: ${inr(d.data.outstanding)} to collect`,
        text: d.text,
        html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;line-height:1.7;color:#111936">${d.text.split("\n").map((l) => `<div>${esc(l) || "&nbsp;"}</div>`).join("")}<p style="font-size:12px;color:#8b94ad;margin-top:22px">You get this because the daily summary is on in Bookwisely, under Settings. Turn it off there any time.</p></div>`,
        fromName: "Bookwisely",
      });
      sent += 1;
    } catch (err) {
      console.error("digest failed for", u.email, err.message);
    }
  }
  return sent;
};

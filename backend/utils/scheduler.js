import { runAllDue } from "../controller/recurring.js";
import { runReminders } from "./reminders.js";
import { runExpiryReminders } from "./expiryReminders.js";
import { runDigests } from "./digest.js";
import { runWinback } from "./winback.js";

// Checks every 30 minutes for recurring invoices that are due.
// Hosts that put the server to sleep when idle (e.g. free tiers) may miss ticks;
// due invoices are still issued the next time the server wakes up, and users can
// press "Run now" on a schedule at any time.
const EVERY = 30 * 60 * 1000;

export const startScheduler = () => {
  const tick = async () => {
    try {
      const n = await runAllDue();
      if (n) console.log(`recurring: issued ${n} invoice(s)`);
      const r = await runReminders();
      if (r) console.log(`reminders: sent ${r} email(s)`);
      const g = await runDigests();
      if (g) console.log(`daily summary: emailed ${g} owner(s)`);
      const w = await runWinback({ apiBase: process.env.BACKEND_URL || process.env.RENDER_EXTERNAL_URL || "" });
      if (w.sent) console.log(`win-back: emailed ${w.sent} inactive user(s)`);
      const x = await runExpiryReminders();
      if (x) console.log(`plan expiry: reminded ${x} account(s)`);
    } catch (err) {
      console.error("recurring scheduler error:", err.message);
    }
  };
  setTimeout(tick, 15_000).unref();            // shortly after boot
  setInterval(tick, EVERY).unref();
};

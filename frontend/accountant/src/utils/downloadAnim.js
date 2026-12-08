// The "your invoice is downloading" animation. Anything that downloads a document calls startDownloadAnim()
// (or playDownloadAnim() when the file is already in hand) and the <DownloadAnimation /> mounted once in App
// shows it: a card while the PDF is prepared, then a short "downloaded" moment, then it slides away.

const MIN_WORKING_MS = 1100;          // long enough to be seen even when the server answers at once
const DONE_MS = 2400;                 // how long the "downloaded" state stays
const LEAVE_MS = 320;                 // the slide-out

let state = { phase: "idle", kind: "document", name: "" };       // idle | working | done | leaving
let seq = 0;
const listeners = new Set();
const timers = new Set();

const set = (next) => { state = { ...state, ...next }; listeners.forEach((l) => l()); };
const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
const clearTimers = () => { timers.forEach(clearTimeout); timers.clear(); };

export const subscribeDownloadAnim = (l) => { listeners.add(l); return () => listeners.delete(l); };
export const getDownloadAnim = () => state;

/** "invoice-INV-2026-0018.pdf" -> "invoice", "Credit Note-CN-1.pdf" -> "credit note" */
const kindOf = (name) => {
  const m = /^([A-Za-z][A-Za-z ]*?)-/.exec(String(name || ""));
  return m ? m[1].trim().toLowerCase() : "document";
};

/**
 * Show the animation. Returns { done(fileName), fail() }:
 *   done  - the file is saved; the animation finishes (after the minimum time)
 *   fail  - hide it at once (the caller shows its own error)
 */
export const startDownloadAnim = (fileName = "") => {
  clearTimers();
  const mine = ++seq;
  const startedAt = Date.now();
  set({ phase: "working", kind: kindOf(fileName), name: fileName });

  return {
    done: (finalName = fileName) => {
      if (mine !== seq) return;
      const wait = Math.max(0, MIN_WORKING_MS - (Date.now() - startedAt));
      later(() => {
        if (mine !== seq) return;
        set({ phase: "done", name: finalName });
        later(() => { if (mine === seq) set({ phase: "leaving" }); }, DONE_MS);
        later(() => { if (mine === seq) set({ phase: "idle" }); }, DONE_MS + LEAVE_MS);
      }, wait);
    },
    fail: () => { if (mine !== seq) return; clearTimers(); set({ phase: "idle" }); },
  };
};

/** For a file that is already downloaded to memory: play the whole animation around the save. */
export const playDownloadAnim = (fileName, save) => {
  const a = startDownloadAnim(fileName);
  try { save(); a.done(fileName); } catch (e) { a.fail(); throw e; }
};

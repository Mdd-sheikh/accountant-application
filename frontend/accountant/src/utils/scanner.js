// A barcode scanner plugged in as a keyboard "types" the code very fast and then presses Enter.
// A person typing never does that, so a quick burst of at least four keys ending in Enter is a scan.

export const MIN_LENGTH = 4;            // shorter bursts are ordinary typing
export const GAP_MS = 80;               // keys further apart than this are a person, not a scanner

/**
 * Read keys as they come. `onScan(code)` is called with a finished code.
 * `feed(key, now)` returns true when the key belonged to a scan (so the caller can keep it out of text boxes).
 */
export const createScanReader = (onScan) => {
  let buf = "", last = 0;
  return {
    feed(key, now = Date.now()) {
      if (now - last > GAP_MS) buf = "";
      last = now;
      if (key === "Enter") {
        const code = buf; buf = "";
        if (code.length >= MIN_LENGTH) { onScan(code); return true; }
        return false;
      }
      if (key.length === 1) buf += key;
      return false;
    },
    reset() { buf = ""; },
  };
};

/** A short beep: high for a scan that worked, low for one that did not. */
export const beep = (good = true) => {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "square"; osc.frequency.value = good ? 1500 : 320;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + (good ? 0.07 : 0.2));
    osc.onended = () => ctx.close();
  } catch { /* no sound is fine */ }
};

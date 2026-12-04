// Automatic sign-out when the device is left alone. The choice is kept on this device only
// (a shared shop computer and your own phone usually want different settings).

export const IDLE_OPTIONS = [
  { value: 0, label: "Never (stay signed in)" },
  { value: 15, label: "After 15 minutes" },
  { value: 30, label: "After 30 minutes" },
  { value: 60, label: "After 1 hour" },
  { value: 240, label: "After 4 hours" },
];

export const IDLE_WARN_SECONDS = 60;                 // a warning this long before signing out
const KEY = "bw_idle_minutes";

export const getIdleMinutes = () => {
  try {
    const n = parseInt(localStorage.getItem(KEY) || "0", 10);
    return IDLE_OPTIONS.some((o) => o.value === n) ? n : 0;
  } catch { return 0; }
};

export const setIdleMinutes = (n) => {
  try { localStorage.setItem(KEY, String(n)); } catch { /* private mode: the choice just will not stick */ }
  window.dispatchEvent(new Event("bw-idle-changed"));
};

export const idleLabel = (minutes) => (minutes >= 60 ? `${minutes / 60} hour${minutes === 60 ? "" : "s"}` : `${minutes} minutes`);

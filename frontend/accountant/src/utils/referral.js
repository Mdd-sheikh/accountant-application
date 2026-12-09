// Remembers which partner's link brought a visitor, so it can be sent when they create an account.
// A link looks like https://bookwisely.in/?ref=RAHU7K3F. The code is kept in this browser for 60 days.
// The server decides whether the code counts (the partner must be approved, and it only applies to a NEW account).

const KEY = "bw-ref";
const DAYS = 60;
const SHAPE = /^[A-Za-z0-9]{4,16}$/;

const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!v?.code || !SHAPE.test(v.code) || Date.now() - v.at > DAYS * 86400000) { localStorage.removeItem(KEY); return null; }
    return v;
  } catch { return null; }
};

/** The partner code to send with sign-up, or "" when there is none. */
export const getRef = () => read()?.code || "";

export const clearRef = () => { try { localStorage.removeItem(KEY); } catch { /* private mode */ } };

/** Call once when the app opens: stores ?ref=CODE from the address and counts the visit. */
export const captureRef = (apiUrl) => {
  try {
    const code = new URLSearchParams(window.location.search).get("ref");
    if (!code || !SHAPE.test(code)) return;
    const upper = code.toUpperCase();
    const known = read();
    localStorage.setItem(KEY, JSON.stringify({ code: upper, at: Date.now() }));
    if (known?.code !== upper) {                              // count a visit once per browser, not on every page view
      fetch(`${apiUrl}/partner/click`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: upper }), keepalive: true }).catch(() => {});
    }
  } catch { /* storage blocked: the visit just is not remembered */ }
};

// The public address of the website, used in links inside emails.
// FRONTEND_URL (server setting) always wins; otherwise a browser-supplied origin
// is accepted only if it is a plain http(s) origin.

export const safeOrigin = (value) => {
  try {
    const u = new URL(value);
    return /^https?:$/.test(u.protocol) ? u.origin : "";
  } catch {
    return "";
  }
};

export const siteOrigin = (browserOrigin) => safeOrigin(process.env.FRONTEND_URL) || safeOrigin(browserOrigin);

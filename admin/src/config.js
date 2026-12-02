// The public website this dashboard manages. Used by "View website" and the blog's "View on website" links.
// Override with VITE_SITE_URL in admin/.env.local if the address ever changes.
export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://bookwisely.netlify.app").replace(/\/$/, "");

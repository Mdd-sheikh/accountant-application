// GSTIN validation and a few GST constants.

export const STATE_NAMES = {
  "01": "Jammu & Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh", "05": "Uttarakhand",
  "06": "Haryana", "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh", "10": "Bihar", "11": "Sikkim",
  "12": "Arunachal Pradesh", "13": "Nagaland", "14": "Manipur", "15": "Mizoram", "16": "Tripura", "17": "Meghalaya",
  "18": "Assam", "19": "West Bengal", "20": "Jharkhand", "21": "Odisha", "22": "Chhattisgarh", "23": "Madhya Pradesh",
  "24": "Gujarat", "26": "Dadra & Nagar Haveli and Daman & Diu", "27": "Maharashtra", "29": "Karnataka", "30": "Goa",
  "31": "Lakshadweep", "32": "Kerala", "33": "Tamil Nadu", "34": "Puducherry", "35": "Andaman & Nicobar Islands",
  "36": "Telangana", "37": "Andhra Pradesh", "38": "Ladakh", "97": "Other Territory",
};

export const GSTIN_RE = /^(0[1-9]|[12]\d|3[0-8]|97|99)[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** The 15th character of a GSTIN is a check digit over the first 14 (mod-36). */
export const gstinCheckChar = (first14) => {
  let sum = 0;
  for (let i = 0; i < 14; i += 1) {
    const v = CHARS.indexOf(first14[i]);
    if (v < 0) return "";
    const x = v * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(x / 36) + (x % 36);
  }
  return CHARS[(36 - (sum % 36)) % 36];
};

/** "empty" | "format" (wrong shape) | "checksum" (right shape, typo inside) | "ok" */
export const checkGstin = (value) => {
  const g = String(value || "").trim().toUpperCase();
  if (!g) return "empty";
  if (!GSTIN_RE.test(g)) return "format";
  return gstinCheckChar(g.slice(0, 14)) === g[14] ? "ok" : "checksum";
};

export const stateCodeOf = (gstinOrPlace) => {
  const s = String(gstinOrPlace || "").trim();
  const code = s.includes("-") ? s.split("-")[0].trim() : s.slice(0, 2);
  return /^\d{2}$/.test(code) ? code : "";
};

// slabs seen on real invoices (old and new); anything else is probably a typo
export const KNOWN_GST_RATES = [0, 0.1, 0.25, 1, 1.5, 3, 5, 6, 7.5, 12, 14, 18, 28, 40];

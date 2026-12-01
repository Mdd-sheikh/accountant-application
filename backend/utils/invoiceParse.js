// Turns "what the AI (or the text fallback) found" into a safe draft the editor can load.
//   sanitizeDraft   clamps every value — nothing from a message or a model is trusted as-is
//   heuristicParse  a plain parser for typed messages, used when no AI key is set
//   matchDraft      links the customer and items to the user's saved records

import { KNOWN_GST_RATES, checkGstin, STATE_NAMES } from "./gst.js";

const str = (v, max) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
const num = (v, { min = 0, max = 1e9 } = {}) => {
  const n = Number(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
};
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export const sanitizeDraft = (raw = {}) => {
  const c = raw.customer || {};
  const gstin = str(c.gstin, 15).toUpperCase();
  const phone = String(c.phone || "").replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "").slice(0, 10);
  const inclusive = raw.priceIncludesGst === true;

  const items = (Array.isArray(raw.items) ? raw.items : []).slice(0, 60).map((i) => {
    const gstRate = i.gstRate == null || i.gstRate === "" ? null : num(i.gstRate, { max: 100 });
    let price = num(i.price, { max: 1e8 });
    if (inclusive && price != null && gstRate != null) price = r2(price / (1 + gstRate / 100));
    return {
      name: str(i.name, 120),
      quantity: num(i.quantity, { min: 0.001, max: 1e6 }) ?? 1,
      unit: str(i.unit, 12),
      price: price == null ? null : r2(price),
      discount: num(i.discount, { max: 1e8 }) ?? 0,
      gstRate: gstRate != null && KNOWN_GST_RATES.includes(gstRate) ? gstRate : null,
      hsn: str(i.hsn, 10).replace(/[^\dA-Za-z]/g, ""),
    };
  }).filter((i) => i.name);

  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.invoiceDate || "")) ? raw.invoiceDate : null;
  const due = raw.dueInDays == null ? null : num(raw.dueInDays, { max: 365 });
  const pos = str(raw.placeOfSupply, 40).toLowerCase();
  const stateEntry = pos ? Object.entries(STATE_NAMES).find(([, name]) => name.toLowerCase() === pos || name.toLowerCase().includes(pos) || pos.includes(name.toLowerCase())) : null;

  return {
    customer: {
      name: str(c.name, 100),
      phone: /^[6-9]\d{9}$/.test(phone) ? phone : "",
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(c.email, 120)) ? str(c.email, 120).toLowerCase() : "",
      gstin: checkGstin(gstin) === "ok" ? gstin : "",
      gstinNote: gstin && checkGstin(gstin) !== "ok" ? gstin : "",       // written but invalid — shown to the user, not applied
      address: str(c.address, 200),
    },
    items,
    dueInDays: due == null ? null : Math.round(due),
    invoiceDate: date,
    placeOfSupplyCode: stateEntry ? stateEntry[0] : "",
    notes: str(raw.notes, 500),
  };
};

// ---------------------------------------------------------------- plain-text fallback

const UNITS = "pcs?|nos?|kgs?|gms?|g|ltrs?|litres?|liters?|mtrs?|meters?|boxes|box|bags?|units?|sets?|hrs?|hours?|bottles?|packs?|dozen";
const MONEY = "(?:₹|rs\\.?|inr)?\\s*(\\d[\\d,]*(?:\\.\\d+)?)";

const LINE_PATTERNS = [
  // "2 x Widget @ 500" · "3 pcs of Cement at 350" · "10 bags cement - 350"
  new RegExp(`^(?<qty>\\d+(?:\\.\\d+)?)\\s*(?<unit>${UNITS})?\\s*(?:x|×|of)?\\s*(?<name>[a-z][^@×]*?)\\s*(?:@|at|x|×|-|–|:|=)\\s*${MONEY}`, "i"),
  // "Widget - 2 pcs @ 500" · "Widget 2 x 500" · "Widget: 2 pcs at 500 each"
  new RegExp(`^(?<name>[a-z].*?)\\s*[-–:]?\\s*(?<qty>\\d+(?:\\.\\d+)?)\\s*(?<unit>${UNITS})?\\s*(?:x|×|@|at)\\s*${MONEY}`, "i"),
  // "Widget qty 2 rate 500"
  new RegExp(`^(?<name>[a-z].*?)\\s+(?:qty|quantity)\\s*[:=]?\\s*(?<qty>\\d+(?:\\.\\d+)?)\\s*(?<unit>${UNITS})?\\s+(?:rate|price)\\s*[:=]?\\s*${MONEY}`, "i"),
  // "Consulting 5000"
  new RegExp(`^(?<name>[a-z][a-z .&/'()-]*?)\\s*[-–:=]?\\s*${MONEY}\\s*(?:\\/-|only)?$`, "i"),
];

export const heuristicParse = (text) => {
  const src = String(text || "").slice(0, 8000);
  const out = { customer: {}, items: [] };

  const gst = src.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/i);
  if (gst) out.customer.gstin = gst[0];
  const email = src.match(/[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}/i);
  if (email) out.customer.email = email[0];
  const phone = src.match(/(?<!\d)(?:\+?91[\s-]?)?([6-9]\d{4}[\s-]?\d{5})(?!\d)/);
  if (phone) out.customer.phone = phone[1].replace(/\D/g, "");

  const cust = src.match(/(?:bill(?:ed)? to|invoice (?:for|to)|customer|client|party|to|for)\s*[:\-]?\s*([A-Z][\w&.'-]*(?:\s+[A-Z&][\w&.'-]*){0,4})/);
  if (cust) out.customer.name = cust[1].trim();

  const due = src.match(/(?:due in|payment (?:in|within)|within|net)\s*(\d{1,3})\s*(?:days?)?/i);
  if (due) out.dueInDays = Number(due[1]);

  const gstAll = src.match(/(?:\+|plus)?\s*(?:gst|tax)\s*(?:@|of|:)?\s*(\d{1,2}(?:\.\d+)?)\s*%|(\d{1,2}(?:\.\d+)?)\s*%\s*gst/i);
  const defaultRate = gstAll ? Number(gstAll[1] || gstAll[2]) : null;
  out.priceIncludesGst = /(?:incl(?:usive|uding)?\.?\s*(?:of\s*)?(?:gst|tax)|gst\s*incl)/i.test(src);

  for (const rawLine of src.split(/\r?\n|;/)) {
    const line = rawLine.replace(/^[\s•\-*\d.)]+(?=[A-Za-z])/, (m) => (/^\s*\d+[.)]\s*$/.test(m) || /^[\s•\-*]+$/.test(m) ? "" : m)).trim();
    if (!line || /^(?:bill|invoice|customer|client|party|to|for|due|payment|gst|note|thanks|hi|hello|dear)\b/i.test(line) && !/[@×]|\bx\b/i.test(line)) continue;
    for (const re of LINE_PATTERNS) {
      const m = line.match(re);
      const g = m?.groups;
      if (!g) continue;
      const price = Number(String(m[m.length - 1]).replace(/,/g, ""));
      const name = g.name.replace(/\s+/g, " ").replace(/[-–:@,]+$/, "").trim();
      if (!name || !Number.isFinite(price)) continue;
      const rateInLine = line.match(/(\d{1,2}(?:\.\d+)?)\s*%/);
      out.items.push({
        name, quantity: g.qty ? Number(g.qty) : 1, unit: g.unit || "", price,
        gstRate: rateInLine ? Number(rateInLine[1]) : defaultRate,
      });
      break;
    }
  }
  return out;
};

// ---------------------------------------------------------------- link to saved records

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\b(m\/s|mr|mrs|ms|pvt|ltd|llp|limited|private|co|company)\b/g, " ").replace(/\s+/g, " ").trim();
const overlap = (a, b) => {
  const x = new Set(norm(a).split(" ").filter(Boolean)), y = new Set(norm(b).split(" ").filter(Boolean));
  if (!x.size || !y.size) return 0;
  let hit = 0; for (const t of x) if (y.has(t)) hit += 1;
  return hit / Math.max(x.size, y.size);
};

/** Find the saved customer / items this draft refers to. Never creates anything. */
export const matchDraft = (draft, customers = [], catalogue = []) => {
  const c = draft.customer;
  let matched = null;
  if (c.gstin) matched = customers.find((x) => String(x.gstNumber || "").toUpperCase() === c.gstin) || null;
  if (!matched && c.phone) matched = customers.find((x) => String(x.phone || "").replace(/\D/g, "").slice(-10) === c.phone) || null;
  if (!matched && c.name) {
    let best = null, score = 0;
    for (const x of customers) { const s = overlap(c.name, x.name); if (s > score) { best = x; score = s; } }
    if (best && score >= 0.6) matched = best;
  }

  const items = draft.items.map((i) => {
    const saved = catalogue.find((x) => norm(x.name) === norm(i.name)) || catalogue.find((x) => overlap(i.name, x.name) >= 0.75);
    return {
      ...i,
      itemId: saved ? String(saved._id) : null,
      price: i.price ?? (saved ? saved.price ?? null : null),
      gstRate: i.gstRate ?? (saved && saved.gstRate != null ? Number(saved.gstRate) : null),
      hsn: i.hsn || saved?.hsnCode || "",
      unit: i.unit || saved?.unit || "",
      fromCatalogue: !!saved,
    };
  });

  return { ...draft, items, customer: { ...c, matchedId: matched ? String(matched._id) : null, matchedName: matched?.name || "" } };
};

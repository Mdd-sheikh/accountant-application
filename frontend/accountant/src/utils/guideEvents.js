// Small shared names so the guide, the demo dialog and the account menu can talk to each other.
export const OPEN_GUIDE_EVENT = "bw-guide-open";          // show the setup guide again
export const OPEN_DEMO_EVENT = "bw-demo-open";            // open the "Try it with demo data" dialog
export const DEMO_CREATED_EVENT = "bw-demo-created";      // the demo was created (the guide can close)
export const DEMO_HINT_KEY = "bw_demo_hint";              // sessionStorage: "whatsapp" | "email" | "look", until Share is pressed

// What someone says ("I run a mobile shop") -> one of the business kinds the demo understands.
export const KINDS = [
  { key: "Shop / retail", icon: "fa-store", words: ["shop", "store", "retail", "kirana", "grocery", "mobile", "dukaan", "dukan", "kapda", "clothes", "garment", "stationery", "general", "supermarket", "electronics"] },
  { key: "Services / freelancer", icon: "fa-laptop-code", words: ["service", "services", "consult", "freelanc", "design", "software", "agency", "developer", "photograph", "marketing", "professional", "ca ", "lawyer"] },
  { key: "Restaurant / cafe", icon: "fa-utensils", words: ["restaurant", "cafe", "food", "hotel", "catering", "dhaba", "bakery", "tiffin", "canteen", "sweet", "mithai", "bhojan", "khana"] },
  { key: "Wholesale / trading", icon: "fa-boxes-stacked", words: ["wholesale", "trading", "trader", "distributor", "supplier", "dealer", "agent", "export", "import", "thok"] },
  { key: "Repairs / workshop", icon: "fa-screwdriver-wrench", words: ["repair", "workshop", "garage", "mechanic", "maintenance", "plumber", "electrician", "carpenter", "mistri"] },
  { key: "Education / coaching", icon: "fa-graduation-cap", words: ["coach", "tuition", "school", "class", "teach", "education", "institute", "academy", "training", "course", "padhai"] },
];

export const matchKind = (text) => {
  const t = ` ${String(text || "").toLowerCase()} `;
  let best = null, bestHits = 0;
  for (const k of KINDS) {
    const hits = k.words.filter((w) => t.includes(w)).length;
    if (hits > bestHits) { best = k.key; bestHits = hits; }
  }
  return best;
};

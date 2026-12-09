// POS device settings. They belong to the device, because a printer or a scanner is plugged into one computer,
// so they are kept in this browser and not on the server.

import { useEffect, useState } from "react";

const KEY = "bw-pos-v1";
const OLD_PAPER = "bw-counter-paper";                    // the paper size used to be saved on its own

export const DEFAULTS = {
  printer: {
    mode: "browser",        // "browser": the normal print window (any installed printer)   "direct": a thermal printer talked to straight from the page
    link: "",               // how a direct printer is connected: "usb" | "serial" | "bluetooth"
    name: "",               // what it was called when it was connected
    baud: 9600,             // serial printers only
    paper: "80mm",          // "80mm" | "58mm"
    auto: false,            // print every bill as soon as it is made
    drawer: false,          // open the cash drawer (wired to the printer) when a bill includes cash
  },
  scanner: { on: true, beep: true },
  card: { askRef: false, machine: "" },                // ask for the approval code printed by the card machine
};

const merge = (base, over) => {
  const out = { ...base };
  for (const k of Object.keys(base)) out[k] = { ...base[k], ...(over?.[k] || {}) };
  return out;
};

export const getPos = () => {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { saved = {}; }
  const all = merge(DEFAULTS, saved);
  try { const old = localStorage.getItem(OLD_PAPER); if (old && !saved.printer?.paper) all.printer.paper = old === "58mm" ? "58mm" : "80mm"; } catch { /* nothing to carry over */ }
  all.printer.paper = all.printer.paper === "58mm" ? "58mm" : "80mm";
  return all;
};

/** Change some settings: setPos({ printer: { auto: true } }) changes only that one. */
export const setPos = (patch) => {
  const next = merge(getPos(), patch);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: the choice just will not stick */ }
  window.dispatchEvent(new Event("bw-pos-changed"));
  return next;
};

/** The settings, kept up to date in every part of the screen that uses them. */
export const usePos = () => {
  const [s, setS] = useState(getPos);
  useEffect(() => {
    const update = () => setS(getPos());
    window.addEventListener("bw-pos-changed", update);
    window.addEventListener("storage", update);
    return () => { window.removeEventListener("bw-pos-changed", update); window.removeEventListener("storage", update); };
  }, []);
  return s;
};

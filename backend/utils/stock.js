// Stock movement against the item catalogue (Item.quantity).
// Only items that already have a stock figure are touched, so people who do
// not track stock are unaffected. Items are matched by name (case-insensitive).

import { Item } from "../models/item.js";
import { toNum } from "./invoiceStatus.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Move stock for a list of lines.
 * direction -1 = goods leave (sale), +1 = goods arrive (purchase / return).
 * Returns the moves actually made (so they can be reversed exactly) and warnings.
 */
export const moveStock = async (userId, lines, direction) => {
  const moves = [];
  const warnings = [];

  for (const line of lines || []) {
    const qty = toNum(line.quantity);
    const name = String(line.name || "").trim();
    if (!name || qty <= 0) continue;

    const item = await Item.findOne({ userId, name: new RegExp(`^${escapeRegex(name)}$`, "i") });
    if (!item || item.quantity === undefined || item.quantity === null) continue;   // not tracked

    const before = toNum(item.quantity);
    let after = before + direction * qty;
    if (after < 0) {
      warnings.push(`${item.name}: only ${before} in stock, needed ${qty}`);
      after = 0;
    }
    item.quantity = after;
    await item.save();
    moves.push({ name: item.name, qty: Math.abs(after - before) });
  }
  return { moves, warnings };
};

/** Undo earlier moves (sign +1 puts stock back, -1 takes it out again). */
export const reverseMoves = async (userId, moves, sign) => {
  for (const m of moves || []) {
    const item = await Item.findOne({ userId, name: new RegExp(`^${escapeRegex(m.name)}$`, "i") });
    if (!item || item.quantity === undefined || item.quantity === null) continue;
    item.quantity = Math.max(0, toNum(item.quantity) + sign * toNum(m.qty));
    await item.save();
  }
};

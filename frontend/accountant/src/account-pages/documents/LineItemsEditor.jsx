import React from "react";
import { GST_SLABS } from "./docConfig";
import { formatINR } from "../../utils/format";
import ItemNameInput from "./ItemNameInput";

export const blankLine = () => ({
  key: Math.random().toString(36).slice(2), name: "", hsnCode: "", unit: "", quantity: "1", price: "", discount: "", gstRate: "18",
});

/** Editable item rows (table on desktop, cards on phones). Used by purchases. */
const LineItemsEditor = ({ lines, setLines, catalogue, rows, error }) => {
  const setLine = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const removeLine = (key) => setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.key !== key) : [blankLine()]));

  const addFromCatalogue = (e) => {
    const item = catalogue.find((i) => i._id === e.target.value);
    e.target.value = "";
    if (!item) return;
    const line = {
      key: Math.random().toString(36).slice(2), name: item.name, hsnCode: item.hsnCode || "", unit: item.unit || "",
      quantity: "1", price: String(item.price ?? ""), discount: "", gstRate: String(item.gstRate ?? 18),
    };
    setLines((ls) => (ls.length === 1 && !ls[0].name && !ls[0].price ? [line] : [...ls, line]));
  };

  return (
    <>
      <div className="ac-card-head">
        <h2>Items</h2>
        <select className="ac-select de-pick" onChange={addFromCatalogue} defaultValue="" aria-label="Add from your items">
          <option value="">+ Add from my items</option>
          {catalogue.map((i) => <option key={i._id} value={i._id}>{i.name}</option>)}
        </select>
      </div>

      <div className="de-lines">
        <div className="de-line de-line-head" aria-hidden="true">
          <span>Item</span><span>HSN/SAC</span><span>Qty</span><span>Cost (₹)</span><span>Disc. (₹)</span><span>GST</span><span className="r">Amount</span><span />
        </div>
        {lines.map((l, idx) => (
          <div className="de-line" key={l.key}>
            <div className="de-cell de-name" data-label="Item">
              <ItemNameInput placeholder={`Item ${idx + 1} name`} value={l.name} catalogue={catalogue} onChange={(name) => setLine(l.key, { name })}
                onPick={(item) => setLine(l.key, { name: item.name, hsnCode: item.hsnCode || "", unit: item.unit || "", price: String(item.price ?? ""), gstRate: String(item.gstRate ?? 18) })} />
            </div>
            <div className="de-cell" data-label="HSN/SAC"><input className="ac-input" value={l.hsnCode} inputMode="numeric" onChange={(e) => setLine(l.key, { hsnCode: e.target.value })} /></div>
            <div className="de-cell" data-label="Qty"><input className="ac-input" type="number" min="0" step="any" value={l.quantity} onChange={(e) => setLine(l.key, { quantity: e.target.value })} /></div>
            <div className="de-cell" data-label="Cost (₹)"><input className="ac-input" type="number" min="0" step="0.01" value={l.price} onChange={(e) => setLine(l.key, { price: e.target.value })} /></div>
            <div className="de-cell" data-label="Discount (₹)"><input className="ac-input" type="number" min="0" step="0.01" value={l.discount} onChange={(e) => setLine(l.key, { discount: e.target.value })} /></div>
            <div className="de-cell" data-label="GST">
              <select className="ac-select" value={l.gstRate} onChange={(e) => setLine(l.key, { gstRate: e.target.value })}>
                {GST_SLABS.map((r) => <option key={r} value={r}>{r}%</option>)}
              </select>
            </div>
            <div className="de-cell de-amt" data-label="Amount">{formatINR(rows[idx]?.total)}</div>
            <div className="de-cell de-x">
              <button type="button" className="ac-icon-btn danger" onClick={() => removeLine(l.key)} aria-label="Remove item"><i className="fa-solid fa-trash" /></button>
            </div>
          </div>
        ))}
      </div>
      {error && <small className="ac-error">{error}</small>}

      <button type="button" className="ac-btn ac-btn-ghost ac-btn-sm de-add" onClick={() => setLines((ls) => [...ls, blankLine()])}>
        <i className="fa-solid fa-plus" /> Add another line
      </button>
    </>
  );
};

export default LineItemsEditor;

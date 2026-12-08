import React, { useEffect, useMemo, useRef, useState } from "react";
import { formatINR } from "../../utils/format";

/**
 * Item name box for an invoice line. Clicking or focusing it lists every item
 * already saved in "Items" (no typing needed); typing narrows the list. Picking
 * one fills the whole line and the list closes.
 */
const ItemNameInput = ({ value, onChange, onPick, catalogue = [], placeholder }) => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef(null);

  // close when clicking anywhere else
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const q = String(value || "").trim().toLowerCase();
  const list = useMemo(() => {
    // a name that already matches an item exactly should not hide the others
    const exact = catalogue.some((i) => String(i.name).toLowerCase() === q);
    return !q || exact ? catalogue : catalogue.filter((i) => String(i.name).toLowerCase().includes(q) || String(i.hsnCode || "").includes(q));
  }, [catalogue, q]);

  const choose = (item) => { onPick(item); setOpen(false); setActive(-1); };

  const onKey = (e) => {
    if (e.key === "Escape") return setOpen(false);
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { setOpen(true); return; }
    if (!open || !list.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % list.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? list.length - 1 : a - 1)); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); choose(list[active]); }
  };

  return (
    <div className="de-itempick" ref={box}>
      <input
        className="ac-input"
        placeholder={placeholder}
        value={value}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onKeyDown={onKey}
      />
      {open && catalogue.length > 0 && (
        <ul className="de-itemlist" role="listbox">
          {list.length === 0 && <li className="de-itemlist-empty">No saved item matches. It will be added as a new line item.</li>}
          {list.map((i, n) => (
            <li key={i._id} role="option" aria-selected={n === active} className={n === active ? "on" : ""}
              onPointerDown={(e) => { e.preventDefault(); choose(i); }}>
              <span className="de-it-name">{i.name}</span>
              <span className="de-it-meta">
                {formatINR(i.price)}
                {i.quantity !== undefined && i.quantity !== null ? ` · ${i.quantity} in stock` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
      {open && catalogue.length === 0 && (
        <ul className="de-itemlist"><li className="de-itemlist-empty">No items saved yet. Add them on the Items page, or just type a name.</li></ul>
      )}
    </div>
  );
};

export default ItemNameInput;

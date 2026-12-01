import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Context } from "../../context/Context";
import { formatDate, formatINRWhole } from "../../utils/format";

const DAY = 86400000;

/** Bell in the top bar: what needs attention today, worked out from data already loaded. */
const Notifications = () => {
  const navigate = useNavigate();
  const { invoices, items } = useContext(Context);
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const list = useMemo(() => {
    const now = Date.now();
    const out = [];

    invoices.filter((i) => i.displayStatus === "overdue").forEach((i) => out.push({
      key: `o-${i._id}`, tone: "red", icon: "fa-circle-exclamation",
      title: `${i.invoiceNumber} is overdue`,
      text: `${i.customer?.name || ""} owes ${formatINRWhole(i.balance)} · was due ${formatDate(i.dueDate)}`,
      to: `/503/invoice?q=${encodeURIComponent(i.invoiceNumber)}`, weight: 0,
    }));

    invoices.filter((i) => ["unpaid", "partial"].includes(i.displayStatus) && i.dueDate && new Date(i.dueDate) - now <= 3 * DAY && new Date(i.dueDate) >= now).forEach((i) => out.push({
      key: `d-${i._id}`, tone: "amber", icon: "fa-clock",
      title: `${i.invoiceNumber} is due soon`,
      text: `${i.customer?.name || ""} · ${formatINRWhole(i.balance)} due ${formatDate(i.dueDate)}`,
      to: `/503/invoice?q=${encodeURIComponent(i.invoiceNumber)}`, weight: 1,
    }));

    items.filter((it) => it.quantity !== undefined && it.quantity !== null && it.quantity !== "" && Number(it.quantity) <= 5).forEach((it) => out.push({
      key: `s-${it._id}`, tone: "blue", icon: "fa-box-open",
      title: Number(it.quantity) <= 0 ? `${it.name} is out of stock` : `${it.name} is running low`,
      text: `${it.quantity} left in stock`,
      to: `/503/item?q=${encodeURIComponent(it.name)}`, weight: 2,
    }));

    return out.sort((a, b) => a.weight - b.weight);
  }, [invoices, items]);

  const urgent = list.filter((n) => n.weight < 2).length;

  return (
    <div className="nt" ref={box}>
      <button className="ac-icon-btn nt-btn" onClick={() => setOpen(!open)} aria-label={`Notifications${list.length ? `, ${list.length} items` : ""}`} aria-expanded={open}>
        <i className="fa-regular fa-bell" />
        {list.length > 0 && <span className={`nt-badge ${urgent ? "hot" : ""}`}>{list.length > 9 ? "9+" : list.length}</span>}
      </button>

      {open && (
        <div className="nt-pop">
          <div className="nt-head"><b>Needs attention</b><small>{list.length ? `${list.length} item${list.length === 1 ? "" : "s"}` : "All clear"}</small></div>
          {list.length === 0 ? (
            <div className="nt-empty"><i className="fa-solid fa-circle-check" /><p>Nothing overdue and no low stock. Nice work!</p></div>
          ) : (
            <ul>
              {list.slice(0, 12).map((n) => (
                <li key={n.key}>
                  <button onClick={() => { setOpen(false); navigate(n.to); }}>
                    <span className={`nt-ico ${n.tone}`}><i className={`fa-solid ${n.icon}`} /></span>
                    <span><b>{n.title}</b><small>{n.text}</small></span>
                  </button>
                </li>
              ))}
              {list.length > 12 && <li className="nt-more">+ {list.length - 12} more</li>}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default Notifications;

import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Context } from "../../context/Context";
import { formatINRWhole } from "../../utils/format";
import useRole from "../../utils/useRole";

const ACTIONS = [
  { label: "New invoice", to: "/503/invoice/create", icon: "fa-file-invoice", kw: "create add bill sale" },
  { label: "New quotation", to: "/503/quotation/create", icon: "fa-file-lines", kw: "create estimate" },
  { label: "New proforma invoice", to: "/503/performainvoice/create", icon: "fa-file-contract", kw: "create advance" },
  { label: "New delivery challan", to: "/503/deliverychallan/create", icon: "fa-truck-fast", kw: "create dispatch" },
  { label: "New credit note", to: "/503/creditnote/create", icon: "fa-file-circle-minus", kw: "create refund" },
  { label: "New purchase", to: "/503/purchases/create", icon: "fa-cart-shopping", kw: "create supplier bill" },
  { label: "Add expense", to: "/503/expenses", icon: "fa-receipt", kw: "create spend" },
];

const PAGES = [
  { label: "Dashboard", to: "/503/home", icon: "fa-table-columns", kw: "home overview" },
  { label: "Invoices", to: "/503/invoice", icon: "fa-file-invoice", kw: "sales bills" },
  { label: "Quotations", to: "/503/quotation", icon: "fa-file-lines", kw: "estimates" },
  { label: "Proforma invoices", to: "/503/performainvoice", icon: "fa-file-contract", kw: "" },
  { label: "Delivery challans", to: "/503/deliverychallan", icon: "fa-truck-fast", kw: "dispatch" },
  { label: "Credit notes", to: "/503/creditnote", icon: "fa-file-circle-minus", kw: "" },
  { label: "Sales returns", to: "/503/salesreturn", icon: "fa-rotate-left", kw: "" },
  { label: "Recurring invoices", to: "/503/recurring", icon: "fa-arrows-rotate", kw: "subscription repeat" },
  { label: "Parties (customers)", to: "/503/customer", icon: "fa-users", kw: "clients" },
  { label: "Items", to: "/503/item", icon: "fa-box", kw: "products stock inventory" },
  { label: "Purchases", to: "/503/purchases", icon: "fa-cart-shopping", kw: "suppliers bills payables" },
  { label: "Expenses", to: "/503/expenses", icon: "fa-receipt", kw: "costs" },
  { label: "Receipts", to: "/503/receipts", icon: "fa-indian-rupee-sign", kw: "payments received" },
  { label: "Reports", to: "/503/reports", icon: "fa-chart-pie", kw: "gst hsn profit loss ageing" },
  { label: "Insights — forecast, late payers, checks", to: "/503/insights", icon: "fa-wand-magic-sparkles", kw: "forecast cash flow score late payers health check search ask" },
  { label: "Company profile & invoice design", to: "/503/company", icon: "fa-building", kw: "logo upi bank reminders template" },
  { label: "Settings", to: "/503/account", icon: "fa-gear", kw: "profile team password signature activity" },
];

/** Ctrl/⌘ + K: jump to any page, create anything, or find an invoice, customer or item. */
const CommandPalette = ({ open, onClose }) => {
  const navigate = useNavigate();
  const { invoices, UserCustomerData, items } = useContext(Context);
  const { canWrite } = useRole();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (open) { setQ(""); setActive(0); setTimeout(() => inputRef.current?.focus(), 30); }
  }, [open]);

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    const match = (...vals) => !query || vals.some((v) => String(v || "").toLowerCase().includes(query));
    const out = [];

    // a sentence like "unpaid invoices over 10k" goes to smart search
    if (/\b(unpaid|paid|overdue|pending|outstanding|partial|partially|cancelled|over|above|under|below|between|last|this|next|due|biggest|largest|smallest|oldest)\b|₹/i.test(query) && query.length >= 4) {
      out.push({ group: "Smart search", label: `Search invoices: “${q.trim()}”`, sub: "Understands unpaid, overdue, amounts, dates and names", icon: "fa-wand-magic-sparkles", to: `/503/insights?ask=${encodeURIComponent(q.trim())}` });
    }

    if (canWrite) ACTIONS.filter((a) => match(a.label, a.kw)).slice(0, query ? 6 : 7).forEach((a) => out.push({ group: "Create", ...a }));
    if (query) {
      invoices.filter((i) => match(i.invoiceNumber, i.customer?.name, i.customer?.customerGst)).slice(0, 6)
        .forEach((i) => out.push({ group: "Invoices", label: i.invoiceNumber, sub: `${i.customer?.name || ""} · ${formatINRWhole(i.totalAmount)}`, icon: "fa-file-invoice", to: `/503/invoice?q=${encodeURIComponent(i.invoiceNumber)}` }));
      UserCustomerData.filter((c) => match(c.name, c.phone, c.email, c.gstNumber)).slice(0, 6)
        .forEach((c) => out.push({ group: "Customers (open ledger)", label: c.name, sub: c.phone || c.gstNumber || "", icon: "fa-user", to: `/503/ledger/${c._id}` }));
      items.filter((it) => match(it.name, it.hsnCode, it.category)).slice(0, 5)
        .forEach((it) => out.push({ group: "Items", label: it.name, sub: it.hsnCode ? `HSN ${it.hsnCode}` : "", icon: "fa-box", to: `/503/item?q=${encodeURIComponent(it.name)}` }));
    }
    PAGES.filter((p) => match(p.label, p.kw)).slice(0, query ? 6 : 16).forEach((p) => out.push({ group: "Go to", ...p }));
    return out;
  }, [q, invoices, UserCustomerData, items, canWrite]);

  useEffect(() => { setActive(0); }, [q]);
  useEffect(() => { listRef.current?.querySelector(".cp-item.active")?.scrollIntoView({ block: "nearest" }); }, [active]);

  const go = (r) => { if (!r) return; onClose(); navigate(r.to); };

  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); go(results[active]); }
    else if (e.key === "Escape") { e.preventDefault(); onClose(); }
  };

  let lastGroup = "";
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="cp-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div className="cp" role="dialog" aria-modal="true" aria-label="Search" initial={{ opacity: 0, y: -16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.16 }}>
            <div className="cp-input">
              <i className="fa-solid fa-magnifying-glass" />
              <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search invoices, customers, items — or type a page or action" aria-label="Search" autoComplete="off" />
              <kbd>Esc</kbd>
            </div>
            <div className="cp-list" ref={listRef} role="listbox">
              {results.length === 0 && <div className="cp-empty">Nothing found for “{q}”.</div>}
              {results.map((r, i) => {
                const header = r.group !== lastGroup ? r.group : null;
                lastGroup = r.group;
                return (
                  <React.Fragment key={`${r.group}-${r.to}-${i}`}>
                    {header && <div className="cp-group">{header}</div>}
                    <button role="option" aria-selected={i === active} className={`cp-item ${i === active ? "active" : ""}`} onMouseEnter={() => setActive(i)} onClick={() => go(r)}>
                      <span className="cp-ico"><i className={`fa-solid ${r.icon}`} /></span>
                      <span className="cp-text"><b>{r.label}</b>{r.sub && <small>{r.sub}</small>}</span>
                      {i === active && <kbd>↵</kbd>}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
            <div className="cp-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default CommandPalette;

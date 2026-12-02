import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/* ---------------- toasts ---------------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export const ToastProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const push = useCallback((text, type = "ok") => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, text, type }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), type === "err" ? 6000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.type === "err" ? "err" : ""}`}>
            <i className={`fa-solid ${t.type === "err" ? "fa-circle-exclamation" : "fa-circle-check"}`} /> <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
};

/* ---------------- modal + drawer ---------------- */
export const Modal = ({ open, onClose, title, children, footer, width, drawer = false }) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className={`overlay ${drawer ? "drawer-wrap" : ""}`} onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${drawer ? "drawer" : ""}`} style={!drawer && width ? { maxWidth: width } : undefined} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><i className="fa-solid fa-xmark" /></button></div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};

/* ---------------- result popup: a ring that turns once, with a tick (or cross) inside ---------------- */
export const ResultDialog = ({ open, ok, title, message, onClose }) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => (e.key === "Escape" || e.key === "Enter") && onClose?.();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`result-card ${ok ? "ok" : "bad"}`} role="alertdialog" aria-modal="true" aria-label={title}>
        <div className="result-badge" aria-hidden="true">
          <svg viewBox="0 0 120 120" className="result-ring">
            <circle className="ring-track" cx="60" cy="60" r="52" />
            <circle className="ring-arc" cx="60" cy="60" r="52" />
          </svg>
          <svg viewBox="0 0 120 120" className="result-mark">
            <circle className="mark-disc" cx="60" cy="60" r="38" />
            {ok
              ? <path className="mark-line" d="M44 61 L56 73 L78 48" />
              : <g className="mark-line"><path d="M47 47 L73 73" /><path d="M73 47 L47 73" /></g>}
          </svg>
        </div>
        <h2>{title}</h2>
        <p>{message}</p>
        <button className="btn btn-primary" onClick={onClose} autoFocus>{ok ? "Done" : "Close"}</button>
      </div>
    </div>,
    document.body
  );
};

/* ---------------- small pieces ---------------- */
export const PlanBadge = ({ plan }) => <span className={`badge ${plan === "premium" ? "solid" : plan === "standard" ? "" : "soft"}`}>{plan === "premium" ? <i className="fa-solid fa-crown" /> : null}{String(plan || "free").replace(/^./, (c) => c.toUpperCase())}</span>;

export const Stat = ({ icon, label, value, sub, className = "" }) => (
  <div className={`card stat ${className}`}>
    <span>{icon && <i className={`fa-solid ${icon}`} />}{label}</span>
    <b>{value}</b>
    {sub && <small>{sub}</small>}
  </div>
);

export const Skeleton = ({ h = 18, w = "100%", n = 1 }) => (
  <div style={{ display: "grid", gap: 10 }}>{Array.from({ length: n }, (_, i) => <div key={i} className="skel" style={{ height: h, width: w }} />)}</div>
);

export const Empty = ({ icon = "fa-inbox", text }) => <div className="empty"><i className={`fa-solid ${icon}`} />{text}</div>;

export const ErrorNote = ({ text, onRetry }) => (
  <div className="alert err" role="alert"><i className="fa-solid fa-circle-exclamation" /><div style={{ flex: 1 }}>{text}</div>{onRetry && <button className="btn btn-sm" onClick={onRetry}>Try again</button>}</div>
);

export const Pager = ({ page, pages, total, onPage, label = "results" }) => (
  <div className="pager">
    <span>{total} {label}{pages > 1 ? ` · page ${page} of ${pages}` : ""}</span>
    {pages > 1 && (
      <div className="row">
        <button className="btn btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}><i className="fa-solid fa-chevron-left" /> Prev</button>
        <button className="btn btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next <i className="fa-solid fa-chevron-right" /></button>
      </div>
    )}
  </div>
);

/** A horizontal bar list: label, bar, value. */
export const BarList = ({ rows, format = (n) => n, max }) => {
  const top = max || Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className="bar-row" key={r.label}>
          <span title={r.label} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</span>
          <span className="track"><i className="fill" style={{ width: `${Math.max(2, (r.value / top) * 100)}%` }} /></span>
          <b>{format(r.value)}</b>
        </div>
      ))}
    </div>
  );
};

/** Debounce a value (for search boxes). */
export const useDebounced = (value, ms = 350) => {
  const [v, setV] = useState(value);
  useEffect(() => { const id = setTimeout(() => setV(value), ms); return () => clearTimeout(id); }, [value, ms]);
  return v;
};

/** Load data from the API with loading + error state. */
export const useLoad = (fn, deps) => {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const alive = useRef(true);
  const run = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    fn().then((data) => alive.current && setState({ data, loading: false, error: "" }))
      .catch((err) => alive.current && setState({ data: null, loading: false, error: err?.response?.data?.message || "Could not load this. Please try again." }));
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { alive.current = true; run(); return () => { alive.current = false; }; }, [run]);
  return { ...state, reload: run };
};

import React, { useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Context } from "../../context/Context";
import Modal from "../components/Modal";
import { authHeaders, formatINR, formatINRWhole } from "../../utils/format";
import { buildCounterSummary, istDate, num } from "../../utils/counterMath";
import { getPaper, setPaper } from "../../utils/receipt";
import { printDayReport } from "../../utils/posPrint";

const TAG = "Counter bill";
const dayShift = (date, d) => new Date(new Date(`${date}T12:00:00+05:30`).getTime() + d * 86400000 + 5.5 * 3600000).toISOString().slice(0, 10);
const nice = (date) => new Date(`${date}T12:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const hourLabel = (h) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;
const ICON = { Cash: "fa-money-bill-wave", UPI: "fa-qrcode", Card: "fa-credit-card", Bank: "fa-building-columns", Cheque: "fa-money-check", Other: "fa-wallet" };

/** The day report: what the counter sold, how it was paid and what is still to collect (the "cash register close"). */
const CounterReport = ({ open, onClose, company }) => {
  const { API_URL, invoices } = useContext(Context);
  const [date, setDate] = useState(istDate());
  const [data, setData] = useState(null);
  const [prev, setPrev] = useState(null);
  const [from, setFrom] = useState("server");
  const [loading, setLoading] = useState(false);
  const [paper, setPaperState] = useState(getPaper());

  // bills of one day, taken from what is already loaded in the browser (used when the server is older and has no report)
  const localDay = (d) => (invoices || []).filter((i) => String(i.Remark || "").startsWith(TAG) && istDate(i.createdAt || i.date) === d);

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    setLoading(true);
    axios.get(`${API_URL}/invoice/counter/summary`, { ...authHeaders(), params: { date } })
      .then(({ data: r }) => { if (alive) { setData(r.summary); setPrev(r.previous); setFrom("server"); } })
      .catch(() => {
        if (!alive) return;
        const before = buildCounterSummary(localDay(dayShift(date, -1)));
        setData(buildCounterSummary(localDay(date), { date }));
        setPrev({ date: dayShift(date, -1), bills: before.bills, total: before.total });
        setFrom("device");
      })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, date, API_URL]);

  useEffect(() => { if (open) setDate(istDate()); }, [open]);

  const s = data;
  const maxHour = useMemo(() => Math.max(1, ...(s?.byHour || []).map((h) => h.amount)), [s]);
  const maxMethod = useMemo(() => Math.max(1, ...(s?.byMethod || []).map((m) => m.amount)), [s]);
  const delta = s && prev && prev.total > 0 ? Math.round(((s.total - prev.total) / prev.total) * 100) : null;
  const isToday = date === istDate();

  const text = s ? [
    `${company || "Counter"} · day report ${nice(date)}`,
    `Sales ${formatINR(s.total)} from ${s.bills} bill${s.bills === 1 ? "" : "s"} (average ${formatINR(s.average)})`,
    ...s.byMethod.map((m) => `${m.method}: ${formatINR(m.amount)}`),
    s.pending > 0 ? `Still to collect: ${formatINR(s.pending)}` : "Everything collected",
    s.discount > 0 ? `Discounts given: ${formatINR(s.discount)}` : "",
    `GST in sales: ${formatINR(s.tax.total)}`,
  ].filter(Boolean).join("\n") : "";

  const print = () => printDayReport(s, company).catch((e) => toast.error(e.message || "Could not print the report"));
  const copy = async () => { try { await navigator.clipboard.writeText(text); toast.success("Report copied"); } catch { toast.error("Copy failed"); } };

  return (
    <Modal open={open} onClose={onClose} title="Day report" width={760}
      footer={<>
        <select className="ac-select cr-paper" value={paper} onChange={(e) => { setPaper(e.target.value); setPaperState(e.target.value); }} aria-label="Paper size">
          <option value="80mm">80 mm paper</option><option value="58mm">58 mm paper</option>
        </select>
        <button className="ac-btn ac-btn-ghost" onClick={copy} disabled={!s}><i className="fa-regular fa-copy" /> Copy</button>
        <a className={`ac-btn ac-btn-ghost ${s ? "" : "off"}`} target="_blank" rel="noopener noreferrer" href={s ? `https://wa.me/?text=${encodeURIComponent(text)}` : undefined}><i className="fa-brands fa-whatsapp" /> Share</a>
        <button className="ac-btn ac-btn-primary" onClick={print} disabled={!s || !s.bills}><i className="fa-solid fa-print" /> Print</button>
      </>}>
      <div className="cr">
        <div className="cr-date">
          <button type="button" className="ac-btn ac-btn-ghost" onClick={() => setDate(dayShift(date, -1))} aria-label="Previous day"><i className="fa-solid fa-chevron-left" /></button>
          <div>
            <input className="ac-input" type="date" value={date} max={istDate()} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Report date" />
            <small>{isToday ? "Today" : nice(date)}</small>
          </div>
          <button type="button" className="ac-btn ac-btn-ghost" onClick={() => setDate(dayShift(date, 1))} disabled={isToday} aria-label="Next day"><i className="fa-solid fa-chevron-right" /></button>
        </div>

        {loading && !s ? <div className="ac-skel" style={{ height: 160 }} /> : !s || s.bills === 0 ? (
          <div className="cr-empty"><i className="fa-solid fa-receipt" /><b>No counter bills on {isToday ? "today" : nice(date)}</b><p>Make a bill from the counter and it appears here.{s?.cancelled ? ` (${s.cancelled} cancelled)` : ""}</p></div>
        ) : (
          <>
            <div className="cr-kpis">
              <div className="cr-main"><span>Sales</span><b>{formatINR(s.total)}</b>
                {delta !== null && <em className={delta >= 0 ? "up" : "down"}><i className={`fa-solid ${delta >= 0 ? "fa-arrow-trend-up" : "fa-arrow-trend-down"}`} /> {Math.abs(delta)}% {delta >= 0 ? "more" : "less"} than the day before</em>}
              </div>
              <div><span>Bills</span><b>{s.bills}</b>{s.cancelled > 0 && <small>{s.cancelled} cancelled</small>}</div>
              <div><span>Average bill</span><b>{formatINRWhole(s.average)}</b><small>{s.units} items sold</small></div>
              <div><span>Collected</span><b className="cr-green">{formatINRWhole(s.collected)}</b></div>
              <div><span>Still to collect</span><b className={s.pending > 0 ? "cr-red" : ""}>{formatINRWhole(s.pending)}</b></div>
            </div>

            <div className="cr-cols">
              <section>
                <h4>How it was paid</h4>
                {s.byMethod.length === 0 ? <p className="cr-mut">No payments recorded yet.</p> : s.byMethod.map((m) => (
                  <div className="cr-bar" key={m.method}>
                    <span><i className={`fa-solid ${ICON[m.method] || "fa-wallet"}`} /> {m.method}</span>
                    <div><i style={{ width: `${(m.amount / maxMethod) * 100}%` }} /></div>
                    <b>{formatINR(m.amount)}</b>
                  </div>
                ))}
                <div className="cr-tax">
                  <div><span>Items before discount</span><b>{formatINR(s.gross)}</b></div>
                  {s.discount > 0 && <div><span>Discounts given</span><b className="cr-red">−{formatINR(s.discount)}</b></div>}
                  <div><span>CGST</span><b>{formatINR(s.tax.cgst)}</b></div>
                  <div><span>SGST</span><b>{formatINR(s.tax.sgst)}</b></div>
                  {s.tax.igst > 0 && <div><span>IGST</span><b>{formatINR(s.tax.igst)}</b></div>}
                  {s.charges > 0 && <div><span>Service / packing charges</span><b>{formatINR(s.charges)}</b></div>}
                </div>
              </section>

              <section>
                <h4>Top items</h4>
                {s.topItems.map((i, k) => (
                  <div className="cr-item" key={i.name}><span className="cr-rank">{k + 1}</span><div><b>{i.name}</b><small>{num(i.qty)} sold</small></div><b>{formatINR(i.amount)}</b></div>
                ))}
              </section>
            </div>

            <section>
              <h4>Sales by hour</h4>
              <div className="cr-hours">
                {s.byHour.map((h) => (
                  <div key={h.hour} title={`${hourLabel(h.hour)}: ${h.bills} bill${h.bills === 1 ? "" : "s"}, ${formatINR(h.amount)}`}>
                    <i style={{ height: `${Math.max(6, (h.amount / maxHour) * 100)}%` }} /><small>{hourLabel(h.hour)}</small>
                  </div>
                ))}
              </div>
            </section>
            {from === "device" && <p className="cr-mut"><i className="fa-solid fa-circle-info" /> Worked out from the bills loaded on this device.</p>}
          </>
        )}
      </div>
    </Modal>
  );
};

export default CounterReport;

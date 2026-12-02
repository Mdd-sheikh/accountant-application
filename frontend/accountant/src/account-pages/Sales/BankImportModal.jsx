import React, { useContext, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import Modal from "../components/Modal";
import { parseCSV } from "../components/ImportCSV";
import { Context } from "../../context/Context";
import { apiError, authHeaders, formatDate, formatINR } from "../../utils/format";

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

// "05/03/2025", "5-3-25", "05-Mar-2025", "2025-03-05" -> "2025-03-05"
const toISO = (raw) => {
  const s = String(raw || "").trim().split(/\s+/)[0];
  let y, m, d, x;
  if ((x = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/))) { y = +x[1]; m = +x[2] - 1; d = +x[3]; }
  else if ((x = s.match(/^(\d{1,2})[-/ .]([A-Za-z]{3})[a-z]*[-/ .,]*(\d{2,4})$/))) { d = +x[1]; m = MONTHS[x[2].toLowerCase()]; y = +x[3]; }
  else if ((x = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/))) { d = +x[1]; m = +x[2] - 1; y = +x[3]; }
  else return "";
  if (y < 100) y += 2000;
  if (m == null || m < 0 || m > 11 || d < 1 || d > 31) return "";
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};

const money = (v) => {
  const s = String(v ?? "").replace(/[₹,\s]/g, "");
  const n = parseFloat(s.replace(/(cr|dr)$/i, ""));
  return Number.isFinite(n) ? n : 0;
};

// Find the header row (banks put account details above it) and read out the money that came IN.
const readStatement = (grid) => {
  let head = -1;
  for (let i = 0; i < Math.min(grid.length, 40); i++) {
    const cells = grid[i].map(norm);
    if (cells.some((c) => c.includes("date")) && cells.some((c) => /credit|deposit|amount|^cr/.test(c))) { head = i; break; }
  }
  if (head < 0) return { error: "I couldn't find the column titles (Date, Narration, Credit…). Please export the statement as CSV from your bank's website and try again." };

  const cols = grid[head].map(norm);
  const find = (...tests) => cols.findIndex((c) => tests.some((t) => (t instanceof RegExp ? t.test(c) : c.includes(t))));
  const iDate = (() => { const v = find("transactiondate", "txndate", "valuedate"); return v >= 0 ? v : find("date"); })();
  const iDesc = find("narration", "description", "particulars", "remarks", "details", "transactionremarks");
  const iCredit = find(/^(credit|cr)(amount|amt)?$/, "deposit", "creditamount", "crrs");
  const iDebit = find(/^(debit|dr)(amount|amt)?$/, "withdrawal", "debitamount", "drrs");
  const iAmount = find(/^(transaction)?(amount|amt)(inr|rs)?$/);
  const iType = find(/^(drcr|crdr|type|cr\/dr|transactiontype)$/);
  const iRef = find("refno", "chqno", "utr", "reference", "chequeno", "refnumber");
  if (iDate < 0 || (iCredit < 0 && iAmount < 0)) return { error: "I couldn't tell which column holds the money received. Look for a 'Credit' or 'Deposit' column." };

  const rows = [];
  for (let r = head + 1; r < grid.length; r++) {
    const g = grid[r];
    const date = toISO(g[iDate]);
    if (!date) continue;
    let amount = 0;
    if (iCredit >= 0) amount = money(g[iCredit]);
    else {
      const a = money(g[iAmount]);
      const t = norm(g[iType] || g[iAmount]);
      const isDebit = iDebit >= 0 ? money(g[iDebit]) > 0 : /^(dr|debit|d)$/.test(t) || /dr$/.test(norm(g[iAmount]));
      amount = isDebit ? 0 : a;
    }
    if (!(amount > 0)) continue;
    rows.push({
      date,
      description: String(g[iDesc] ?? "").replace(/\s+/g, " ").trim().slice(0, 160),
      ref: iRef >= 0 ? String(g[iRef] ?? "").trim().slice(0, 40) : "",
      amount: Math.round(amount * 100) / 100,
    });
  }
  return { rows };
};

/**
 * Upload a bank statement (CSV) and the money that came in is matched to open invoices.
 * The owner reviews the suggestions and records them all in one tap.
 */
const BankImportModal = ({ open, onClose, onDone }) => {
  const { API_URL } = useContext(Context);
  const fileRef = useRef(null);
  const [stage, setStage] = useState("pick");          // pick | review | done
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [rows, setRows] = useState([]);                // [{ ...row, invoiceId, on, confident, candidates }]
  const [choices, setChoices] = useState([]);
  const [result, setResult] = useState(null);

  const reset = () => { setStage("pick"); setBusy(false); setProblem(""); setRows([]); setChoices([]); setResult(null); };
  const close = () => { if (busy) return; reset(); onClose(); };

  const readFile = async (file) => {
    setProblem("");
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return setProblem("That file is over 3 MB. Export a shorter date range.");
    if (!/\.(csv|txt)$/i.test(file.name)) return setProblem("Please choose a CSV file. Most banks let you download statements as CSV or Excel; if you have Excel, save it as CSV first.");
    const parsed = readStatement(parseCSV(await file.text()));
    if (parsed.error) return setProblem(parsed.error);
    if (!parsed.rows.length) return setProblem("No money-received entries were found in that file.");
    if (parsed.rows.length > 500) return setProblem("That statement has more than 500 payments. Please upload a shorter period.");

    setBusy(true);
    try {
      const { data } = await axios.post(`${API_URL}/invoice/reconcile/match`, { rows: parsed.rows }, authHeaders());
      setChoices(data.choices);
      setRows(parsed.rows.map((r, i) => {
        const m = data.matches[i];
        return { ...r, key: r.ref || `${r.date}|${r.amount}|${i}`, invoiceId: m.best?.invoiceId || "", on: !!m.confident, confident: m.confident, why: m.best?.why || [], candidates: m.candidates };
      }));
      setStage("review");
    } catch (err) { setProblem(apiError(err, "Could not read that statement")); } finally { setBusy(false); }
  };

  const patch = (i, p) => setRows((rs) => rs.map((r, k) => (k === i ? { ...r, ...p } : r)));
  const chosen = rows.filter((r) => r.on && r.invoiceId);
  const chosenTotal = chosen.reduce((s, r) => s + r.amount, 0);
  const matchedCount = rows.filter((r) => r.invoiceId).length;

  const apply = async () => {
    setBusy(true);
    try {
      const { data } = await axios.post(`${API_URL}/invoice/reconcile/apply`, {
        items: chosen.map((r) => ({ invoiceId: r.invoiceId, amount: r.amount, date: r.date, description: r.description || "Bank statement", key: r.key })),
      }, authHeaders());
      setResult(data);
      setStage("done");
      if (data.recorded) onDone?.();
    } catch (err) { toast.error(apiError(err, "Could not record the payments")); } finally { setBusy(false); }
  };

  const labelOf = (c) => `${c.invoiceNumber} · ${c.customer || "—"} · ${formatINR(c.balance)} due`;

  return (
    <Modal open={open} onClose={close} width={860} title="Import bank statement"
      footer={stage === "review" ? (
        <>
          <button className="ac-btn ac-btn-ghost" onClick={reset} disabled={busy}>Start over</button>
          <button className="ac-btn ac-btn-primary" onClick={apply} disabled={busy || chosen.length === 0}>
            {busy ? "Recording…" : chosen.length ? `Record ${chosen.length} payment${chosen.length === 1 ? "" : "s"} · ${formatINR(chosenTotal)}` : "Tick the payments to record"}
          </button>
        </>
      ) : stage === "done" ? <button className="ac-btn ac-btn-primary" onClick={close}>Done</button> : null}>

      {stage === "pick" && (
        <div className="bk-pick">
          <p className="bk-lead">Upload your bank statement. Money received is matched to your unpaid invoices automatically, so you only confirm.</p>
          <input ref={fileRef} type="file" accept=".csv,.txt,text/csv" hidden onChange={(e) => { readFile(e.target.files?.[0]); e.target.value = ""; }} />
          <button className="ac-btn ac-btn-primary bk-drop" onClick={() => fileRef.current?.click()} disabled={busy}>
            <i className={`fa-solid ${busy ? "fa-spinner fa-spin" : "fa-file-arrow-up"}`} /> {busy ? "Matching payments…" : "Choose statement (CSV)"}
          </button>
          {problem && <p className="ac-error" role="alert"><i className="fa-solid fa-circle-exclamation" /> {problem}</p>}
          <ul className="bk-tips">
            <li>Download the statement from your bank's website as <b>CSV</b> (or Excel, then Save As CSV).</li>
            <li>Only money <b>received</b> is used. Payments you made are ignored.</li>
            <li>Nothing is recorded until you review and confirm. Uploading the same statement twice won't create duplicates.</li>
          </ul>
        </div>
      )}

      {stage === "review" && (
        <>
          <p className="bk-sum"><b>{rows.length}</b> payment{rows.length === 1 ? "" : "s"} received · <b>{matchedCount}</b> matched to an invoice. Sure matches are already ticked.</p>
          <div className="bk-list">
            {rows.map((r, i) => (
              <div key={r.key} className={`bk-row${r.on ? " on" : ""}`}>
                <label className="bk-check"><input type="checkbox" checked={r.on} disabled={!r.invoiceId} onChange={(e) => patch(i, { on: e.target.checked })} /></label>
                <div className="bk-what">
                  <b>{formatINR(r.amount)}</b>
                  <small>{formatDate(r.date)}</small>
                  <span title={r.description}>{r.description || "—"}</span>
                </div>
                <div className="bk-match">
                  <select className="ac-select" value={r.invoiceId} onChange={(e) => patch(i, { invoiceId: e.target.value, on: !!e.target.value, confident: false })} aria-label="Invoice to record this payment against">
                    <option value="">Not an invoice payment</option>
                    {(r.candidates.length ? r.candidates : []).map((c) => <option key={c.invoiceId} value={c.invoiceId}>{labelOf(c)}</option>)}
                    {choices.filter((c) => !r.candidates.some((x) => x.invoiceId === c.invoiceId)).map((c) => <option key={c.invoiceId} value={c.invoiceId}>{labelOf(c)}</option>)}
                  </select>
                  {r.invoiceId && r.why.length > 0 && <small className={r.confident ? "bk-ok" : ""}>{r.confident ? "✓ " : ""}{r.why.join(" · ")}</small>}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {stage === "done" && result && (
        <div className="ac-empty">
          <i className="fa-solid fa-circle-check" />
          <strong>{result.message}{result.recorded ? ` · ${formatINR(result.total)}` : ""}</strong>
          {result.skipped > 0 && <p>{result.skipped} skipped (already recorded or not valid).</p>}
          {result.problems?.map((p) => <p key={p} className="ac-error">{p}</p>)}
        </div>
      )}
    </Modal>
  );
};

export default BankImportModal;

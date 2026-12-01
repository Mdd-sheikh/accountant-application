import React, { useRef, useState } from "react";
import Modal from "./Modal";
import { downloadCSV } from "../../utils/format";

// minimal CSV reader: quoted fields, commas/newlines inside quotes, BOM, \r\n
export const parseCSV = (text) => {
  const rows = [];
  let row = [], cell = "", quoted = false;
  const src = String(text).replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((v) => v.trim() !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((v) => v.trim() !== "")) rows.push(row);
  return rows;
};

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Import rows from a CSV file.
 *  columns  [{ key, label, aliases?: [] }]   header names are matched loosely
 *  validate (row) => error string | ""
 *  send     async (row) => void               called once per valid row
 */
const ImportCSV = ({ open, onClose, title, columns, sample, validate, send, onDone }) => {
  const fileRef = useRef(null);
  const [rows, setRows] = useState([]);
  const [fileName, setFileName] = useState("");
  const [problem, setProblem] = useState("");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);

  const reset = () => { setRows([]); setFileName(""); setProblem(""); setProgress(0); setResult(null); setRunning(false); };
  const close = () => { if (running) return; reset(); onClose(); };

  const read = async (file) => {
    reset();
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setProblem("That file is over 2 MB. Please split it into smaller files.");
    setFileName(file.name);
    const grid = parseCSV(await file.text());
    if (grid.length < 2) return setProblem("The file needs a header row and at least one data row.");

    // find which column is which, ignoring case, spaces and punctuation
    const header = grid[0].map(norm);
    const index = {};
    columns.forEach((c) => {
      const names = [c.key, c.label, ...(c.aliases || [])].map(norm);
      index[c.key] = header.findIndex((h) => names.includes(h));
    });
    const missing = columns.filter((c) => c.required && index[c.key] === -1).map((c) => c.label);
    if (missing.length) return setProblem(`Missing column: ${missing.join(", ")}. Download the template to see the expected headers.`);
    if (grid.length - 1 > 500) return setProblem("Please import at most 500 rows at a time.");

    setRows(grid.slice(1).map((cells, i) => {
      const row = {};
      columns.forEach((c) => { row[c.key] = index[c.key] === -1 ? "" : String(cells[index[c.key]] ?? "").trim(); });
      return { n: i + 2, data: row, error: validate(row) };
    }));
  };

  const good = rows.filter((r) => !r.error);

  const run = async () => {
    setRunning(true);
    let ok = 0;
    const failed = [];
    for (let i = 0; i < good.length; i++) {
      try { await send(good[i].data); ok++; }
      catch (e) { failed.push(`Row ${good[i].n}: ${e.response?.data?.message || e.message || "failed"}`); }
      setProgress(Math.round(((i + 1) / good.length) * 100));
    }
    setRunning(false);
    setResult({ ok, failed });
    onDone?.();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      width={720}
      footer={
        result ? (
          <button className="ac-btn ac-btn-primary" onClick={close}>Done</button>
        ) : (
          <>
            <button className="ac-btn ac-btn-ghost" onClick={close} disabled={running}>Cancel</button>
            <button className="ac-btn ac-btn-primary" onClick={run} disabled={running || good.length === 0}>
              {running ? `Importing… ${progress}%` : `Import ${good.length} row${good.length === 1 ? "" : "s"}`}
            </button>
          </>
        )
      }
    >
      {result ? (
        <div className="imp-result">
          <i className={`fa-solid ${result.failed.length ? "fa-triangle-exclamation" : "fa-circle-check"}`} />
          <h4>{result.ok} imported{result.failed.length ? `, ${result.failed.length} failed` : ""}</h4>
          {result.failed.length > 0 && <ul>{result.failed.slice(0, 10).map((f) => <li key={f}>{f}</li>)}</ul>}
        </div>
      ) : (
        <>
          <p className="imp-hint">Upload a CSV file (from Excel or Google Sheets: <b>File → Save as CSV</b>). The first row must be the column names.</p>
          <div className="imp-actions">
            <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => read(e.target.files?.[0])} />
            <button className="ac-btn ac-btn-primary" onClick={() => fileRef.current?.click()}><i className="fa-solid fa-upload" /> Choose CSV file</button>
            <button className="ac-btn ac-btn-ghost" onClick={() => downloadCSV(`${title.toLowerCase().replace(/\W+/g, "-")}-template.csv`, [columns.map((c) => c.label), ...sample])}><i className="fa-solid fa-download" /> Download template</button>
            {fileName && <span className="imp-file"><i className="fa-regular fa-file" /> {fileName}</span>}
          </div>

          {problem && <p className="imp-problem"><i className="fa-solid fa-circle-exclamation" /> {problem}</p>}

          {rows.length > 0 && (
            <>
              <p className="imp-summary">
                <b>{good.length}</b> ready to import{rows.length - good.length > 0 && <> · <span className="imp-bad">{rows.length - good.length} with problems (will be skipped)</span></>}
              </p>
              <div className="ac-table-wrap" style={{ maxHeight: 280, overflow: "auto" }}>
                <table className="ac-table" style={{ minWidth: 520 }}>
                  <thead><tr><th>#</th>{columns.slice(0, 4).map((c) => <th key={c.key}>{c.label}</th>)}<th>Status</th></tr></thead>
                  <tbody>
                    {rows.slice(0, 50).map((r) => (
                      <tr key={r.n}>
                        <td>{r.n}</td>
                        {columns.slice(0, 4).map((c) => <td key={c.key}>{r.data[c.key] || "—"}</td>)}
                        <td>{r.error ? <span className="ac-badge ac-badge-red" title={r.error}>{r.error}</span> : <span className="ac-badge ac-badge-green">OK</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rows.length > 50 && <small className="imp-hint">Showing the first 50 of {rows.length} rows.</small>}
            </>
          )}
          {running && <div className="imp-bar"><div style={{ width: `${progress}%` }} /></div>}
        </>
      )}
    </Modal>
  );
};

export default ImportCSV;

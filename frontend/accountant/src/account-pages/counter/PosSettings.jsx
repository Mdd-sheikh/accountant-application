import React, { useContext, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Context } from "../../context/Context";
import Modal from "../components/Modal";
import { setPos, usePos } from "../../utils/posSettings";
import { connectBluetooth, connectSerial, connectUsb, disconnectPrinter, onPrinter, printBytes, printerState, support } from "../../utils/posPrinter";
import { testBytes } from "../../utils/escpos";
import { openCashDrawer } from "../../utils/posPrint";
import { beep } from "../../utils/scanner";

const BAUDS = [9600, 19200, 38400, 57600, 115200];
// the browser says one of these when the person closes the "choose a device" window
const cancelled = (e) => ["NotFoundError", "AbortError"].includes(e?.name) || /cancel|no device selected|chosen/i.test(String(e?.message));

const Switch = ({ id, checked, onChange, children, hint, disabled }) => (
  <label className={`ps-switch ${disabled ? "off" : ""}`} htmlFor={id}>
    <input id={id} type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    <span className="ps-track" aria-hidden="true"><i /></span>
    <span className="ps-label"><b>{children}</b>{hint && <small>{hint}</small>}</span>
  </label>
);

/** POS devices: the receipt printer, the barcode scanner and the card machine. Saved on this device. */
const PosSettings = ({ open, onClose }) => {
  const { items } = useContext(Context);
  const pos = usePos();
  const can = useMemo(() => support(), [open]);        // eslint-disable-line react-hooks/exhaustive-deps
  const [link, setLink] = useState(printerState());
  const [busy, setBusy] = useState("");
  const [scan, setScan] = useState("");

  useEffect(() => onPrinter(setLink), []);

  const run = async (what, fn, ok) => {
    setBusy(what);
    try { await fn(); if (ok) toast.success(ok); }
    catch (e) { if (!cancelled(e)) toast.error(e?.message || "Something went wrong with the device"); }
    finally { setBusy(""); }
  };
  const connect = (kind) => run(kind, async () => {
    const st = kind === "usb" ? await connectUsb() : kind === "serial" ? await connectSerial(pos.printer.baud) : await connectBluetooth();
    setPos({ printer: { mode: "direct", link: kind, name: st.name } });
  }, "Printer connected");

  const p = pos.printer;
  const testPrint = () => run("test", () => printBytes(testBytes({ paper: p.paper, printer: link.name, drawer: false })), "Test page sent to the printer");
  const drawer = () => run("drawer", openCashDrawer, "Cash drawer signal sent");
  const leave = () => run("leave", async () => { await disconnectPrinter(); }, "Printer disconnected");

  const matched = scan.trim() ? (items || []).find((i) => String(i.barcode || "").trim() === scan.trim()) : null;
  const onScan = (e) => {
    setScan(e.target.value);
    if (pos.scanner.beep && e.target.value.length > scan.length + 3) beep(true);           // a whole code arrived at once
  };

  const direct = p.mode === "direct";

  return (
    <Modal open={open} onClose={onClose} title="POS devices" width={680}
      footer={<button className="ac-btn ac-btn-primary" onClick={onClose}>Done</button>}>
      <div className="ps">
        <p className="ps-intro"><i className="fa-solid fa-circle-info" /> These settings are saved on <b>this device</b>, because the printer and scanner are plugged into it. Set each counter computer once.</p>

        {/* ───────── receipt printer ───────── */}
        <section className="ps-card">
          <header><span className="ps-ico"><i className="fa-solid fa-print" /></span><div><h4>Receipt printer</h4><small>Thermal printers for 58 mm and 80 mm paper</small></div>
            <em className={`ps-state ${direct && link.connected ? "on" : ""}`}>{direct ? (link.connected ? "Connected" : "Not connected") : "Print window"}</em></header>

          <div className="ps-modes" role="radiogroup" aria-label="How to print">
            <button type="button" role="radio" aria-checked={!direct} className={!direct ? "on" : ""} onClick={() => setPos({ printer: { mode: "browser" } })}>
              <i className="fa-regular fa-window-maximize" /><b>Normal print window</b><small>Works with any printer installed on this computer</small>
            </button>
            <button type="button" role="radio" aria-checked={direct} className={direct ? "on" : ""} onClick={() => setPos({ printer: { mode: "direct" } })}>
              <i className="fa-solid fa-bolt" /><b>Thermal printer, direct</b><small>No print window. Prints in about a second</small>
            </button>
          </div>

          <div className="ps-row">
            <label htmlFor="ps-paper">Paper width</label>
            <select id="ps-paper" className="ac-select" value={p.paper} onChange={(e) => setPos({ printer: { paper: e.target.value } })}>
              <option value="80mm">80 mm (48 characters a line)</option><option value="58mm">58 mm (32 characters a line)</option>
            </select>
          </div>

          {direct && (
            <div className="ps-connect">
              {link.connected ? (
                <div className="ps-linked">
                  <span><i className="fa-solid fa-circle-check" /> <b>{link.name}</b> <small>via {link.kind === "usb" ? "USB" : link.kind === "serial" ? "serial / Bluetooth COM" : "Bluetooth"}</small></span>
                  <div>
                    <button type="button" className="ac-btn ac-btn-ghost" onClick={testPrint} disabled={!!busy}><i className="fa-solid fa-file-lines" /> {busy === "test" ? "Sending…" : "Test print"}</button>
                    <button type="button" className="ac-btn ac-btn-ghost" onClick={drawer} disabled={!!busy}><i className="fa-solid fa-box-open" /> Open drawer</button>
                    <button type="button" className="ac-btn ac-btn-ghost" onClick={leave} disabled={!!busy}><i className="fa-solid fa-link-slash" /> Disconnect</button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="ps-hint">Switch the printer on, plug it in (or pair it), then choose how it is connected. Your browser asks you to pick the device.</p>
                  <div className="ps-links">
                    <button type="button" className="ac-btn ac-btn-ghost" onClick={() => connect("usb")} disabled={!can.usb || !!busy}><i className="fa-brands fa-usb" /> {busy === "usb" ? "Waiting…" : "USB"}</button>
                    <button type="button" className="ac-btn ac-btn-ghost" onClick={() => connect("serial")} disabled={!can.serial || !!busy}><i className="fa-solid fa-plug" /> {busy === "serial" ? "Waiting…" : "Serial / Bluetooth COM"}</button>
                    <button type="button" className="ac-btn ac-btn-ghost" onClick={() => connect("bluetooth")} disabled={!can.bluetooth || !!busy}><i className="fa-brands fa-bluetooth-b" /> {busy === "bluetooth" ? "Waiting…" : "Bluetooth"}</button>
                  </div>
                  {can.serial && (
                    <div className="ps-row">
                      <label htmlFor="ps-baud">Serial speed</label>
                      <select id="ps-baud" className="ac-select" value={p.baud} onChange={(e) => setPos({ printer: { baud: Number(e.target.value) } })}>
                        {BAUDS.map((b) => <option key={b} value={b}>{b} baud{b === 9600 ? " (most printers)" : ""}</option>)}
                      </select>
                    </div>
                  )}
                  {!can.usb && !can.serial && !can.bluetooth && <p className="ps-warn"><i className="fa-solid fa-triangle-exclamation" /> This browser cannot connect to printers. Use Chrome or Edge, or keep the normal print window.</p>}
                  {can.usb && <p className="ps-hint small">USB tip: on Windows the printer must use the WinUSB driver for the browser to reach it. If USB will not connect, try Serial or Bluetooth, or the normal print window.</p>}
                </>
              )}
              <Switch id="ps-drawer" checked={p.drawer} onChange={(v) => setPos({ printer: { drawer: v } })} hint="For a cash drawer plugged into the printer's drawer port">Open the cash drawer when a bill includes cash</Switch>
            </div>
          )}

          <Switch id="ps-auto" checked={p.auto} onChange={(v) => setPos({ printer: { auto: v } })} hint={direct ? "The receipt comes out as soon as you press Make bill" : "The print window opens as soon as you press Make bill"}>Print every bill automatically</Switch>
        </section>

        {/* ───────── barcode scanner ───────── */}
        <section className="ps-card">
          <header><span className="ps-ico"><i className="fa-solid fa-barcode" /></span><div><h4>Barcode scanner</h4><small>USB or Bluetooth scanners that type like a keyboard</small></div>
            <em className={`ps-state ${pos.scanner.on ? "on" : ""}`}>{pos.scanner.on ? "On" : "Off"}</em></header>
          <Switch id="ps-scan" checked={pos.scanner.on} onChange={(v) => setPos({ scanner: { on: v } })} hint="Scan a pack and the item is added to the bill">Use a barcode scanner at the counter</Switch>
          <Switch id="ps-beep" checked={pos.scanner.beep} disabled={!pos.scanner.on} onChange={(v) => setPos({ scanner: { beep: v } })}>Beep on every scan</Switch>
          <div className="ps-test">
            <label htmlFor="ps-scantest">Try it: click here and scan a barcode</label>
            <input id="ps-scantest" className="ac-input" value={scan} onChange={onScan} placeholder="The scanned number appears here" autoComplete="off" />
            {scan.trim() && (matched
              ? <p className="ps-ok"><i className="fa-solid fa-circle-check" /> Matches <b>{matched.name}</b></p>
              : <p className="ps-warn"><i className="fa-solid fa-circle-exclamation" /> No item has this barcode yet. Add it on the item (Items, then Barcode).</p>)}
          </div>
        </section>

        {/* ───────── card machine ───────── */}
        <section className="ps-card">
          <header><span className="ps-ico"><i className="fa-solid fa-credit-card" /></span><div><h4>Card machine</h4><small>The swipe / tap machine on your counter</small></div>
            <em className={`ps-state ${pos.card.askRef ? "on" : ""}`}>{pos.card.askRef ? "Notes on" : "Off"}</em></header>
          <Switch id="ps-ref" checked={pos.card.askRef} onChange={(v) => setPos({ card: { askRef: v } })} hint="Type the code printed on the machine's slip, so every card payment can be matched to your bank statement">Ask for the approval code on card payments</Switch>
          <div className="ps-row">
            <label htmlFor="ps-mach">Machine name</label>
            <input id="ps-mach" className="ac-input" value={pos.card.machine} onChange={(e) => setPos({ card: { machine: e.target.value } })} placeholder="e.g. HDFC machine" maxLength={40} />
          </div>
          <p className="ps-hint small"><i className="fa-solid fa-circle-info" /> Enter the amount on the machine, take the card, then note the approval code here. A live link that sends the amount to the machine for you needs your machine provider's account and keys (Razorpay POS, Pine Labs, PhonePe and others), so it is set up per provider.</p>
        </section>
      </div>
    </Modal>
  );
};

export default PosSettings;

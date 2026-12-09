// Talking to a thermal receipt printer straight from the page, with no print window.
//
//   USB        WebUSB          Chrome, Edge, Opera (desktop and Android)
//   Serial     Web Serial      Chrome, Edge, Opera on a computer (USB-to-serial and Bluetooth "COM" printers)
//   Bluetooth  Web Bluetooth   Chrome, Edge, Opera on Android and computers (printers that use Bluetooth Low Energy)
//
// The browser asks the person to pick the device once; after that it can be used again without asking (USB and serial).
// Everything here needs a secure page (https or localhost). Sending a job is just: await printBytes(bytes).

let conn = null;                                       // { kind, name, send(bytes), close() }
const listeners = new Set();

const BLE_SERVICES = [                                 // the services that common Bluetooth receipt printers use
  "000018f0-0000-1000-8000-00805f9b34fb", "0000ff00-0000-1000-8000-00805f9b34fb", "0000fff0-0000-1000-8000-00805f9b34fb",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455", "e7810a71-73ae-499d-8c15-faa9aef0c3f2", "0000ae30-0000-1000-8000-00805f9b34fb",
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const emit = () => listeners.forEach((fn) => fn(printerState()));

export const printerState = () => ({ connected: !!conn, kind: conn?.kind || "", name: conn?.name || "" });
export const onPrinter = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

/** Which ways of connecting this browser can do. */
export const support = () => {
  const n = typeof navigator !== "undefined" ? navigator : {};
  return { usb: "usb" in n, serial: "serial" in n, bluetooth: "bluetooth" in n, secure: typeof window === "undefined" ? true : window.isSecureContext !== false };
};

const lost = (kind) => () => { if (conn?.kind === kind) { conn = null; emit(); } };         // the cable was pulled or it switched off

// ---------------------------------------------------------------- Web Serial
const openSerial = async (port, baudRate) => {
  await port.open({ baudRate: Number(baudRate) || 9600 });
  const writer = port.writable.getWriter();
  const info = port.getInfo?.() || {};
  const name = info.usbVendorId ? `USB serial printer (${info.usbVendorId.toString(16)}:${(info.usbProductId || 0).toString(16)})` : "Serial printer";
  port.addEventListener?.("disconnect", lost("serial"));
  return { kind: "serial", name, send: (b) => writer.write(b), close: async () => { try { writer.releaseLock(); await port.close(); } catch { /* already closed */ } } };
};
export const connectSerial = async (baud) => {
  if (!support().serial) throw new Error("This browser cannot use serial printers. Try Chrome or Edge on a computer.");
  await disconnectPrinter();
  conn = await openSerial(await navigator.serial.requestPort(), baud);
  emit(); return printerState();
};

// ---------------------------------------------------------------- WebUSB
const findOut = (device) => {
  let best = null;
  for (const cfg of device.configurations || [device.configuration].filter(Boolean)) {
    for (const itf of cfg.interfaces) {
      for (const alt of itf.alternates) {
        for (const ep of alt.endpoints) {
          if (ep.direction === "out" && ep.type === "bulk") {
            const cand = { itf: itf.interfaceNumber, alt: alt.alternateSetting, ep: ep.endpointNumber, printer: alt.interfaceClass === 7 };
            if (!best || (cand.printer && !best.printer)) best = cand;
          }
        }
      }
    }
  }
  return best;
};
const openUsb = async (device) => {
  await device.open();
  if (!device.configuration) await device.selectConfiguration(1);
  const out = findOut(device);
  if (!out) throw new Error("This USB device has no place to send print data. Is it a receipt printer?");
  await device.claimInterface(out.itf);
  if (out.alt) await device.selectAlternateInterface(out.itf, out.alt);
  const name = [device.manufacturerName, device.productName].filter(Boolean).join(" ") || "USB printer";
  return {
    kind: "usb", name,
    send: async (bytes) => { for (let i = 0; i < bytes.length; i += 4096) await device.transferOut(out.ep, bytes.slice(i, i + 4096)); },
    close: async () => { try { await device.releaseInterface(out.itf); await device.close(); } catch { /* already closed */ } },
  };
};
export const connectUsb = async () => {
  if (!support().usb) throw new Error("This browser cannot use USB printers. Try Chrome or Edge.");
  await disconnectPrinter();
  const device = await navigator.usb.requestDevice({ filters: [] });
  conn = await openUsb(device);
  navigator.usb.addEventListener?.("disconnect", (e) => { if (e.device === device) lost("usb")(); });
  emit(); return printerState();
};

// ---------------------------------------------------------------- Web Bluetooth (low energy)
const openBle = async (device) => {
  const server = await device.gatt.connect();
  let ch = null;
  for (const service of await server.getPrimaryServices()) {
    for (const c of await service.getCharacteristics()) {
      if (c.properties.writeWithoutResponse || c.properties.write) { ch = c; break; }
    }
    if (ch) break;
  }
  if (!ch) throw new Error("Could not find where this Bluetooth device accepts print data.");
  device.addEventListener?.("gattserverdisconnected", lost("bluetooth"));
  const send = async (bytes) => {
    const size = 100;                                               // small pieces, so slow printers keep up
    for (let i = 0; i < bytes.length; i += size) {
      const part = bytes.slice(i, i + size);
      if (ch.properties.writeWithoutResponse && ch.writeValueWithoutResponse) await ch.writeValueWithoutResponse(part);
      else await ch.writeValue(part);
      await sleep(18);
    }
  };
  return { kind: "bluetooth", name: device.name || "Bluetooth printer", send, close: async () => { try { device.gatt.disconnect(); } catch { /* already off */ } } };
};
export const connectBluetooth = async () => {
  if (!support().bluetooth) throw new Error("This browser cannot use Bluetooth printers. Try Chrome on Android or a computer.");
  await disconnectPrinter();
  const device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: BLE_SERVICES });
  conn = await openBle(device);
  emit(); return printerState();
};

// ---------------------------------------------------------------- use and leave
export const disconnectPrinter = async () => {
  const c = conn; conn = null;
  if (c) { try { await c.close(); } catch { /* nothing more to do */ } emit(); }
};

/** Send a job. Throws if no printer is connected. */
export const printBytes = async (bytes) => {
  if (!conn) throw new Error("The printer is not connected.");
  try { await conn.send(bytes); }
  catch (e) { throw new Error(`The printer did not accept the job (${String(e.message || e).slice(0, 90)}).`); }
};

/** After a page reload: connect again to a printer the browser already trusts (USB and serial only, no question asked). */
export const reconnect = async (kind, baud) => {
  if (conn) return printerState();
  try {
    if (kind === "serial" && support().serial) {
      const [port] = await navigator.serial.getPorts();
      if (port) { conn = await openSerial(port, baud); emit(); }
    } else if (kind === "usb" && support().usb) {
      const [device] = await navigator.usb.getDevices();
      if (device) { conn = await openUsb(device); emit(); }
    }
  } catch { conn = null; }                                          // the printer is off or busy: the person can press Connect
  return printerState();
};

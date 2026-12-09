// One place that decides how a bill or a report is printed:
// straight to the connected thermal printer when there is one, otherwise through the normal print window.

import { getPos } from "./posSettings";
import { printBytes, printerState } from "./posPrinter";
import { drawerBytes, receiptBytes, reportBytes } from "./escpos";
import { printHTML, receiptHTML, reportHTML } from "./receipt";

const directPrinter = () => {
  const p = getPos().printer;
  return p.mode === "direct" && printerState().connected ? p : null;
};
const hasCash = (bill) => (bill.payments || []).some((x) => x.method === "Cash" && Number(x.amount) > 0);

/** Print a till receipt. Resolves "direct" or "browser", saying which way it went. */
export const printBill = async (bill) => {
  const d = directPrinter();
  if (d) {
    await printBytes(receiptBytes(bill, { paper: d.paper, drawer: d.drawer && hasCash(bill) }));
    return "direct";
  }
  await printHTML(receiptHTML(bill, { width: getPos().printer.paper }));
  return "browser";
};

/** Print the day report. */
export const printDayReport = async (summary, company) => {
  const d = directPrinter();
  if (d) { await printBytes(reportBytes(summary, { company, paper: d.paper })); return "direct"; }
  await printHTML(reportHTML(summary, { company, width: getPos().printer.paper }));
  return "browser";
};

/** Open the cash drawer (it is wired to the printer). */
export const openCashDrawer = async () => {
  if (!directPrinter()) throw new Error("Connect a thermal printer first. The cash drawer is opened through it.");
  await printBytes(drawerBytes());
};

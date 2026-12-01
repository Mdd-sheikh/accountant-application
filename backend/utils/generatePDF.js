import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import { generateHTML } from "./generateHTML.js";
import { resolvePdfAssets } from "./pdfAssets.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---- one browser shared by all requests (launching Chromium is the slow part) ----
let browserPromise = null;
let idleTimer = null;
const IDLE_MS = 5 * 60 * 1000;

const launch = async (executablePath) =>
  puppeteer.launch(
    executablePath
      ? { executablePath, headless: true, args: ["--no-sandbox"] }
      : {
          args: chromium.args,
          defaultViewport: chromium.defaultViewport,
          executablePath: await chromium.executablePath(),
          headless: chromium.headless,
        }
  );

const getBrowser = async (executablePath) => {
  if (!browserPromise) {
    browserPromise = launch(executablePath).then((b) => {
      b.on("disconnected", () => { browserPromise = null; });
      return b;
    }).catch((err) => { browserPromise = null; throw err; });
  }
  const browser = await browserPromise;
  // free the memory when nobody has asked for a PDF for a while
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => closeBrowser(), IDLE_MS);
  idleTimer.unref?.();
  return browser;
};

export const closeBrowser = async () => {
  const p = browserPromise;
  browserPromise = null;
  if (p) (await p.catch(() => null))?.close().catch(() => {});
};

/**
 * Render an invoice / document to a PDF.
 * Returns { buffer, logoStatus, template }.
 * options: { template, accent } override the company's saved design;
 *          { assets, executablePath } are used by tests.
 */
export const renderPDFDetailed = async (doc, type = "invoice", options = {}) => {
  const assets = options.assets || (await resolvePdfAssets(doc, options));
  const html = generateHTML(doc, type, assets);
  const number = doc.invoiceNumber || doc.docNumber || "";

  const run = async () => {
    const browser = await getBrowser(options.executablePath);
    const page = await browser.newPage();
    try {
      // the page is fully self-contained (fonts + images are embedded): block everything else
      await page.setRequestInterception(true);
      page.on("request", (req) => {
        const url = req.url();
        if (url.startsWith("data:") || url.startsWith("about:")) req.continue();
        else req.abort();
      });

      await page.setContent(html, { waitUntil: "load", timeout: 20000 });
      await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});

      const buffer = await page.pdf({
        format: "A4",
        printBackground: true,
        margin: { top: "10mm", bottom: "16mm", left: "12mm", right: "12mm" },
        displayHeaderFooter: true,
        headerTemplate: "<span></span>",
        footerTemplate: `<div style="width:100%;font-size:8px;color:#7b86a3;padding:0 12mm;display:flex;justify-content:space-between;font-family:Arial,sans-serif">
          <span>${esc(number)}</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`,
      });
      return Buffer.from(buffer);
    } finally {
      await page.close().catch(() => {});
    }
  };

  let buffer;
  try {
    buffer = await run();
  } catch (err) {
    // a crashed / stale browser: start a fresh one and try once more
    await closeBrowser();
    buffer = await run();
  }
  return { buffer, logoStatus: assets.logoStatus, template: assets.template };
};

export const renderPDF = async (doc, type = "invoice", options = {}) =>
  (await renderPDFDetailed(doc, type, options)).buffer;

export const pdfFileName = (doc, type = "invoice") =>
  `${type}-${String(doc.invoiceNumber || doc.docNumber || "file").replace(/[^A-Za-z0-9_-]/g, "-")}.pdf`;

/** Stream the PDF as a download. `options` may carry { template, accent }. */
export const generatePDF = async (doc, res, type = "invoice", options = {}) => {
  try {
    const { buffer, logoStatus, template } = await renderPDFDetailed(doc, type, options);

    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename=${pdfFileName(doc, type)}`,
      // lets the app tell the user why a logo is missing
      "X-Pdf-Logo": logoStatus,
      "X-Pdf-Template": template,
      "Access-Control-Expose-Headers": "X-Pdf-Logo, X-Pdf-Template, Content-Disposition",
    });
    res.end(buffer);
  } catch (error) {
    console.error("PDF ERROR 👉", error);
    res.status(500).json({
      success: false,
      message: "The PDF could not be created on the server. Please try again in a moment.",
      error: error.message,
    });
  }
};

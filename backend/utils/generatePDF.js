import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import { generateHTML } from "./generateHTML.js";

/** Render an invoice / document to a PDF buffer. */
export const renderPDF = async (doc, type = "invoice") => {
  const html = generateHTML(doc, type);
  let browser;
  try {
    browser = await puppeteer.launch({
      args: chromium.args,
      defaultViewport: chromium.defaultViewport,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless,
    });

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });

    return await page.pdf({ format: "A4", printBackground: true });
  } finally {
    // never leave a Chromium process behind, even after a failure
    if (browser) await browser.close().catch(() => {});
  }
};

export const pdfFileName = (doc, type = "invoice") =>
  `${type}-${String(doc.invoiceNumber || doc.docNumber || "file").replace(/[^A-Za-z0-9_-]/g, "-")}.pdf`;

/** Stream the PDF as a download. */
export const generatePDF = async (doc, res, type = "invoice") => {
  try {
    const pdfBuffer = await renderPDF(doc, type);

    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename=${pdfFileName(doc, type)}`,
    });
    res.end(pdfBuffer);
  } catch (error) {
    console.error("PDF ERROR 👉", error);
    res.status(500).json({
      message: "PDF generation failed",
      error: error.message,
    });
  }
};

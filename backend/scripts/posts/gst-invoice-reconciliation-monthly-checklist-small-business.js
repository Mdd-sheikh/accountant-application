import { url } from "../blog-images.js";
// One blog article. Publish it with:  node scripts/publish-post.js scripts/posts/gst-invoice-reconciliation-monthly-checklist-small-business.js
// (add --dry first to check it without touching the database)

const SITE = "https://bookwisely.in";

export default {
  slug: "gst-invoice-reconciliation-monthly-checklist-small-business",
  title: "GST Invoice Reconciliation: A Simple Monthly Checklist for Small Businesses",
  excerpt: "Searches for GST invoice reconciliation keep rising in India. Here is a plain monthly routine for a small business: match your sales to GSTR-1, your purchases to GSTR-2B, and fix mismatches before you file GSTR-3B.",
  tags: ["gst", "reconciliation", "gst returns"],
  coverImage: url("invoice-5-new-invoice"),
  seoTitle: "GST Invoice Reconciliation: Monthly Checklist for Small Business",
  seoDescription: "How to do GST invoice reconciliation each month: match sales with GSTR-1 and purchases with GSTR-2B, spot mismatches, protect your ITC and file GSTR-3B calmly.",
  authorName: "Bookwisely Team",
  content: `"GST invoice reconciliation" is one of the search terms around GST invoices that has been climbing in India. Search it on Google and the page fills with explainers on GSTR-1, GSTR-2A, GSTR-2B, GSTR-3B and the Invoice Management System. Useful, but written for accountants.

If you run a small business, you need something shorter: what to match, in what order, and what to do when the numbers do not agree. This is that routine.

> This is general information, not tax advice. Rules, deadlines and portal features change, so confirm the details with your CA and the GST portal.

## What reconciliation means

GST reconciliation is **matching your own records with what the GST portal shows**, and with each other, so that the tax you pay and the credit you claim are correct. Doing it every month catches small errors before they turn into notices or lost credit.

For a small business it comes down to two checks:

1. **Sales:** do the invoices you issued match what is reported on the portal?
2. **Purchases:** do the bills you want credit for match what your suppliers reported about you?

## The documents you need

| Document | What it tells you |
|---|---|
| **Your sales invoices** | What you billed this month, with tax |
| **GSTR-1** | The sales details you report to the portal |
| **Your purchase bills** | What you bought and the tax on it |
| **GSTR-2B** | A fixed monthly statement of the input tax credit (ITC) available to you, based on suppliers' filings |
| **GSTR-3B** | Your summary return, where you pay tax and claim ITC |
| **Invoice Management System (IMS)** | A portal tool where you can accept, reject or hold supplier invoices before they settle into your ITC |

## Part 1: Reconcile your sales

1. **Export your invoice list** for the month from your billing software or sheet.
2. **Compare it with your GSTR-1 figures.** Check the number of invoices, the taxable value and the tax split into CGST, SGST and IGST.
3. **Look for the usual mistakes:**
   - An invoice that was **cancelled** but still counted
   - A **credit note** that was not reported
   - The **wrong place of supply**, so CGST and SGST were charged where IGST was due
   - A **wrong or missing GSTIN** on a business customer's invoice
   - A **duplicate or skipped invoice number**
4. **Fix it in the right place.** Corrections to a return follow the portal's rules and timelines, so ask your CA before changing anything already filed.

## Part 2: Reconcile your purchases

1. **List the bills** you received this month.
2. **Compare them with GSTR-2B.** For each bill, check the supplier's GSTIN, the invoice number, the date and the tax amount.
3. **Sort the result into three piles:**
   - **Matched:** you can claim credit as usual
   - **In your books, not in GSTR-2B:** the supplier may not have filed or may have made a mistake. Ask them
   - **In GSTR-2B, not in your books:** a bill you forgot to record, or an invoice that is not yours
4. **Do not claim credit you cannot support.** If a bill does not appear for you, follow up with the supplier before you rely on it.
5. **Use the IMS if it applies to you.** Review supplier invoices there and act on them within the portal's time window.

## Part 3: Check before you file GSTR-3B

- The **tax on sales** in GSTR-3B agrees with your invoice list, adjusted for credit notes
- The **ITC you claim** is no more than what your matched bills and GSTR-2B support
- The **tax you owe in cash** is set aside before the due date
- You have saved **proof of what you filed**, such as the acknowledgement and the figures you used

## A 30-minute monthly routine

- **Day 1 to 5:** record every purchase bill and issue any missing invoice or credit note
- **Before GSTR-1:** match your invoice list with the figures to be reported
- **After GSTR-2B is ready:** match your purchase bills against it and message suppliers about gaps
- **Before GSTR-3B:** run the three checks above, then file
- **Once a quarter:** ask your CA to look at the summary

## Mismatch? What to do first

| What you see | Likely cause | First step |
|---|---|---|
| Sales total differs from GSTR-1 | Cancelled invoice or credit note | Check the invoice list for status changes |
| Tax split differs | Wrong place of supply | Open the invoice and check the state |
| Bill missing from GSTR-2B | Supplier has not filed or got the GSTIN wrong | Contact the supplier |
| Extra invoice in GSTR-2B | Not recorded in your books, or not yours | Check the supplier name and number |
| Small difference of a few rupees | Rounding | Compare line by line |

## How clean invoices make this easier

Most reconciliation pain starts at invoice time. A wrong GSTIN, a skipped number or the wrong tax split on one invoice shows up again every month in the match. Good habits at billing time save hours later:

- Number invoices in **one running series** and cancel instead of deleting
- Pick the **place of supply** correctly, so the tax splits right
- Record **credit notes** the day you issue them
- Keep **customers' GSTINs** saved and reuse them

Our [GST invoice format guide](/gst-invoice-format) and [what is a GST invoice](/guides/what-is-a-gst-invoice) cover what each invoice must show.

## Where Bookwisely fits

Bookwisely helps with the sales side, the invoices themselves. It does **not file returns** and it does **not reconcile with the GST portal for you**.

- **Every plan:** GST tax invoices with the CGST, SGST or IGST split from the place of supply, a running number series, credit notes, customers and items, and PDF, WhatsApp and email sharing
- **Standard (₹75 a month):** a GST filing helper that gives you the GSTR-1 and GSTR-3B figures to check against the portal
- **Premium (₹150 a month):** a read-only link for your CA, so they can see the figures without your password

You can [start with the free plan](/free-gst-billing-software) or see the [full plan comparison](/billing).

## Frequently asked questions

**What is GST invoice reconciliation?**
It is matching your sales and purchase records with the data on the GST portal, such as GSTR-1 and GSTR-2B, so your tax and your input credit are correct.

**How often should I reconcile?**
Every month, before you file GSTR-3B. A small monthly check is easier than fixing a year at once.

**Can I do GST reconciliation in Excel?**
Yes. Many small businesses match their invoice list and purchase list against the portal downloads using a sheet. It works for a low number of invoices. If you issue many invoices, a billing tool that keeps clean data helps.

**What if a supplier's invoice is missing in GSTR-2B?**
Ask the supplier to check that they filed and that your GSTIN and the invoice details were entered correctly. Do not claim credit you cannot support. Ask your CA if the delay is long.

**Does Bookwisely reconcile my purchases with GSTR-2B?**
No. It helps you issue correct GST invoices and gives you figures for your sales returns. The matching with the portal is done on the portal or with your CA's tools.

**Do I still need my CA?**
Yes, for filing and for anything unclear. Good records make their work faster.
`,
};

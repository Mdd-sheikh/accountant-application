import { url } from "../blog-images.js";
// One blog article. Publish it with:  node scripts/publish-post.js scripts/posts/gst-e-invoice-for-import-of-services-from-1-january-2027.js
// (add --dry first to check it without touching the database)

const SITE = "https://bookwisely.in";

export default {
  slug: "gst-e-invoice-for-import-of-services-from-1-january-2027",
  title: "GST E-Invoice for Import of Services From 1 January 2027: Does It Apply to You?",
  excerpt: "From 1 January 2027, businesses already on GST e-invoicing are reported to need an IRN for self-invoices on imported services. Here is what is changing, who it covers, who can relax, and a short checklist.",
  tags: ["gst", "e-invoice", "import of services"],
  coverImage: url("invoice-5-new-invoice"),
  seoTitle: "GST E-Invoice for Import of Services from 1 Jan 2027: Who Needs It",
  seoDescription: "E-invoicing is reported to extend to reverse-charge self-invoices on import of services from 1 January 2027. See who is covered, what to do and what stays the same.",
  authorName: "Bookwisely Team",
  content: `A search that has jumped in India lately is **"import services GST e-invoice 2027"**. If you pay a foreign software company, an overseas consultant or a group company abroad, you may have seen headlines saying that e-invoicing is coming to these purchases. Here is a plain version.

> This is general information, not tax advice. The details below come from the notification and from public tax updates as reported in late 2026. Dates and rules can change, so read the notification itself and confirm with your CA before you act.

## What is changing

Until now, GST e-invoicing has been about **your sales**. A business above the turnover limit reports each B2B invoice to the Invoice Registration Portal (IRP) and gets an **Invoice Reference Number (IRN)** and a QR code.

As reported, **Notification No. 04/2026-Central Tax, dated 26 October 2026**, extends this to certain **purchases** from **1 January 2027**:

- **Import of services** on which you pay GST under **reverse charge (RCM)**, for example a foreign software subscription, overseas professional fees or charges from a group company abroad
- **Domestic reverse-charge supplies** bought from unregistered suppliers

On these, you do not receive a tax invoice from the supplier. You raise a **self-invoice** yourself. Under the change, that self-invoice is to be reported to the IRP and given an IRN.

## Quick summary

| Point | What has been reported |
|---|---|
| Start date | **1 January 2027** |
| Early use | Some reports say the live IRP will allow early generation from **15 December 2026**. Check the portal |
| Who | Taxpayers **already covered by e-invoicing** (aggregate turnover above **₹5 crore**), subject to the usual exemptions |
| What | **Self-invoices** on import of services and domestic RCM purchases from unregistered suppliers |
| Time limit | Raise the self-invoice within **30 days** of receiving the supply (Section 31(3)(f) of the CGST Act) |
| Supply type codes | **RCMIMP** for import of services, **RCMDOM** for domestic RCM |
| Not covered | B2C, and import of goods |
| Unchanged | How RCM tax is paid and how ITC is claimed |

## Does this apply to you?

Ask three questions:

1. **Are you already required to issue e-invoices?** If your aggregate turnover is below the e-invoicing limit, the new rule is not expected to apply to you. Many small shops and service businesses fall here.
2. **Do you pay for services from outside India?** Think of cloud tools, ad platforms, foreign freelancers and overseas group charges. If you pay none, there is nothing to report.
3. **Is GST payable by you under RCM on those services?** Some imports may not result in a tax payable by you, and rules differ by case. Your CA can confirm.

If you answer no to the first question, you can relax, but keep an eye on your turnover. Crossing the limit brings in the whole e-invoicing system.

## If it does apply: a simple checklist

- **List your import-of-service payments** for the last six months: supplier, country, amount and what the service was
- **Decide who raises the self-invoice** and when, so it falls within the 30-day window
- **Ask your software provider** whether it supports the new supply types and the updated schema
- **Test on the sandbox**, if your accountant or software provider offers it, before the live date
- **Keep the IRN and QR code** with the bill and the payment proof
- **Keep your ITC records tidy.** The rules for credit are reported to be unchanged, but a missing IRN on a covered self-invoice can cause questions

## Common mistakes to avoid

- Treating a foreign supplier's **invoice or receipt** as if it were your self-invoice
- **Forgetting small recurring charges** such as a monthly software plan
- Raising the self-invoice **late**, outside the 30-day window
- Using a **wrong supplier country, place of supply or value** that does not match your payment
- Assuming "the software will do it" without checking that it supports the new type

## What stays the same

Your regular **sales e-invoicing** continues as before. The tax on import of services, the way you pay it and the way you claim credit are reported to stay as they are. The new step is the reporting and the IRN.

## Where Bookwisely fits

Bookwisely is a billing tool for **sales invoices**. It does not file GST returns, and it does not submit anything to the government portals itself.

- For a sales invoice, it can **prepare the e-invoice JSON file** that you upload to the IRP yourself to get an IRN.
- It does **not** currently claim support for the new reverse-charge **self-invoice** types, so if this rule covers you, check with your CA and your software provider before relying on any tool.
- For most small businesses, whose turnover is below the e-invoicing limit, the practical step is simply to keep **clean, numbered GST invoices** and good records.

Our [GST invoice format guide](/gst-invoice-format) and [what is a GST invoice](/guides/what-is-a-gst-invoice) cover what each sales invoice must show. You can also [start with the free plan](/free-gst-billing-software) or see the [plans](/billing).

## Frequently asked questions

**What is e-invoicing for import of services?**
It is the reported extension of GST e-invoicing, from 1 January 2027, to the self-invoice a business raises when it pays GST under reverse charge on services bought from outside India.

**Who has to follow it?**
Businesses that are already covered by GST e-invoicing, which means aggregate turnover above ₹5 crore, as reported. Confirm your own position with your CA.

**Is a foreign supplier's invoice enough?**
Under reverse charge you raise a self-invoice. A foreign invoice or receipt is not a substitute. Your CA can tell you what to keep with it.

**What is an IRN?**
An Invoice Reference Number is a unique code the IRP generates when an invoice is reported to it. It comes with a QR code.

**Does this change how I pay tax or claim ITC?**
The payment of reverse-charge GST and the rules for input tax credit are reported to be unchanged. The new part is the IRN.

**Is a small business affected?**
Usually not, if turnover is below the e-invoicing limit. Check each year, because the limit is based on aggregate turnover.
`,
};

// Four step-by-step articles with screenshots of the real Bookwisely app (all screenshots use made-up sample data).
// The screenshots live in frontend/accountant/public/blog-images and are served from the website itself.
// Run `node scripts/seed-blog.js` to add them to the blog (see that file).

import { MORE } from "./blog-posts-more.js";

export const SITE = "https://bookwisely.in";
const img = (name, alt) => `![${alt}](${SITE}/blog-images/${name}.jpg)`;

const A = "how-to-create-a-demo-account-in-bookwise";
const B = "how-to-create-a-gst-invoice-in-bookwise-step-by-step";
const C = "create-gst-invoice-from-whatsapp-message-smart-fill";
const D = "share-gst-invoice-collect-upi-payment-follow-up";

export const POSTS = [
  // ------------------------------------------------------------------------------------------------------------------
  {
    slug: A,
    title: "How to Try Bookwisely With a Demo Account in 60 Seconds",
    excerpt: "Want to see how GST invoicing works before you type in your real business? Add a demo account in one tap: a sample customer, three items and a ready invoice, all clearly marked and removable.",
    tags: ["demo", "getting started", "guide"],
    coverImage: `${SITE}/blog-images/demo-3-pick-type.jpg`,
    seoTitle: "Bookwisely Demo Account: Try GST Invoicing in 60 Seconds",
    seoDescription: "Step by step: add a Bookwisely demo account with a sample customer, items and invoice, send it to yourself, then remove it in one tap. No real data needed.",
    content: `Most people don't want to fill in a long form just to find out whether an invoicing app suits them. So Bookwisely lets you **try everything with sample data first**. In about a minute you get a sample customer, three sample items and a finished invoice, and you can send that invoice to your own WhatsApp or email to see exactly what your customers will receive.

This guide walks through it with screenshots. Everything you see below uses made-up sample data.

## What the demo gives you

When you add a demo account, Bookwisely creates:

- **1 sample customer**, with a name and address
- **3 sample items**, with realistic prices and GST rates for the type of business you pick
- **1 ready invoice**, numbered DEMO/0001

Every one of these is labelled "sample" so you can never confuse it with real work. Your **real invoice numbers are not affected**, so your first real invoice will still start from number 1 in your own series.

## Step 1: Open your dashboard

Sign in with Google and you land on the dashboard. A short checklist, "Get started with Bookwisely", shows what a new account needs: set up your company, add how customers pay you, add a customer, add what you sell, send your first invoice and turn on payment reminders. Each step takes under a minute.

${img("demo-1-get-started", "The Get started with Bookwisely checklist on a new dashboard")}
*The checklist on a brand-new dashboard. The demo option sits at the bottom of it.*

If you would rather look around first, scroll to the end of the checklist and choose **Or try it with demo data**.

## Step 2: Tell Bookwisely what you do

A window called "Try Bookwisely with demo data" opens. You have two ways to answer:

1. **Say it.** Tap the microphone and speak in English or Hindi, for example "I run a mobile shop" or "main restaurant chalata hoon".
2. **Tap it.** Choose the closest match: Shop or retail, Services or freelancer, Restaurant or cafe, Wholesale or trading, Repairs or workshop, Education or coaching.

${img("demo-2-choose-business", "The demo window asking what your business does")}
*Speak or tap. The sample items are matched to your type of business.*

Why it asks: the sample items and their GST rates fit your kind of work. A shop gets products, a freelancer gets services.

## Step 3: Add the demo account

Pick your business type and the **Add demo account** button turns blue. Tap it.

${img("demo-3-pick-type", "Shop or retail selected and the Add demo account button ready")}
*Pick one and the button lights up. The small print under it says what gets added.*

It takes a couple of seconds to add the customer, the items and the invoice.

## Step 4: Choose where to send it

When the demo is ready, Bookwisely shows the sample invoice and asks the useful question: **where do you want to send it?**

- **WhatsApp**
- **Email**
- **Just let me look**

${img("demo-4-demo-ready", "Your demo is ready with options to send by WhatsApp or email")}
*Choose how you would send a real invoice. We then show you the Share button to press.*

Choose WhatsApp or Email and Bookwisely takes you to the invoice list and makes the **Share** button glow, so you learn the one button you will use every day. Send it to yourself to see the message and the invoice page your customer would get.

## Step 5: Look around the demo invoice

The invoice list now has a banner saying "You're looking at demo data". Your sample invoice is in the list below it.

${img("demo-5-demo-invoice", "The invoices page showing the demo data banner and the Remove demo data button")}
*The banner keeps it obvious that this is sample data, with a Remove demo data button right beside it.*

Things worth trying while you are here:

- Open the invoice and look at how CGST and SGST are split.
- Press **Share** and see the customer view, with the pay-by-UPI section.
- Open the **Follow-ups** list to see how overdue and soon-due invoices are gathered in one place.
- Try making a second invoice from scratch. Our guide on [creating your first real invoice, step by step](/blog/${B}) shows every field.

## Step 6: Remove the demo data when you are done

Tap **Remove demo data** in the banner and the sample customer, items and invoice are cleared. Your real customers, items and invoices are never touched. You can add the demo again later if you want to show a colleague or a new team member how it works.

## Common questions

**Will the demo use up a real invoice number?** No. Demo invoices use their own DEMO series, so your real numbering starts clean.

**Can I only add one demo?** Yes, one set of demo data at a time. Remove it first if you want to start the demo again.

**Is the demo invoice a legal tax invoice?** No. It is sample data for learning. Use your real company and customer details for real sales, and check anything specific to your business with your CA.

**Do I need GST details to try it?** No. You can explore without a GSTIN. You will want your own details later, which our [GST invoice guide](/guides/what-is-a-gst-invoice) explains.

## What to do next

1. Remove the demo data.
2. Set up your company details, once.
3. Create your first real invoice with our [step-by-step guide](/blog/${B}), or save time by letting Bookwisely read a WhatsApp message with [Smart fill](/blog/${C}).

Ready to try it yourself? [Open Bookwisely](/) and add a demo account in about a minute.
`,
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    slug: B,
    title: "How to Create a GST Invoice in Bookwisely: Step-by-Step With Screenshots",
    excerpt: "A complete walkthrough of making your first real GST invoice: set up your company, add a customer and items, check the CGST/SGST split, and save, with a screenshot of every step.",
    tags: ["gst", "invoicing", "guide"],
    coverImage: `${SITE}/blog-images/invoice-7-add-items.jpg`,
    seoTitle: "How to Create a GST Invoice Online: Step-by-Step Guide",
    seoDescription: "Create a GST invoice in Bookwisely step by step with screenshots: company details, customer, items with HSN and GST rates, CGST/SGST split, due date and save.",
    content: `Making a GST invoice should not mean wrestling with a spreadsheet. In Bookwisely, once your company, customers and items are saved, a new invoice takes about a minute. This guide takes you through the whole process, with a screenshot for each step.

The screenshots use sample data (a made-up business called Sharma Traders), so none of the names, numbers or GSTINs are real.

> New to GST invoices? Read [what a GST invoice must contain](/guides/what-is-a-gst-invoice) first, then come back.

## Before you start: what you need

- Your business name, address and, if you are registered, your **GSTIN**
- Your customer's name and address, and their GSTIN if they have one
- What you are selling: the item names, prices and GST rates (and HSN or SAC codes if you use them)

You only enter these once. After that Bookwisely remembers them.

## Step 1: Set up your company profile (once)

Open **Company** from the left menu. This is the business whose name and details appear on every invoice.

${img("invoice-2-company", "The Company profile page with business name, GSTIN, mobile, email and address")}
*Fill in your business name, GSTIN, phone, email and address. These print on every invoice.*

Fill in:

- **Business name** (required)
- **GSTIN**, if you are GST registered
- **Mobile and email**, so customers know how to reach you
- **Address, city and pincode**

You can also upload your logo here. Press **Save changes** when you are done.

**Tip:** scroll down the same page to add your **UPI ID and bank details**. They are shown as a payment QR code and bank details on your invoices, which helps you [get paid faster](/blog/${D}).

## Step 2: Add your customer

Open **Parties** to see your customers and what each one owes you. Press **Add customer**.

${img("invoice-3-add-customer", "The Add customer form with GSTIN, name, mobile, email and address")}
*Only the name is required. Add a GSTIN and the address if your customer is registered.*

Type the customer's name, mobile, email and address. If they have a GSTIN, enter it. Then press **Save customer**.

You can also import many customers at once with **Import CSV**.

## Step 3: Add the items you sell

Open **Items**. This is your catalogue, so you can add products and services to an invoice with one tap instead of typing them again.

${img("invoice-4-items", "The Items page listing sample products with HSN codes, prices and GST rates")}
*Each item stores its price, unit, HSN or SAC code and GST rate.*

Press **Add item** and enter the name, the unit (for example pieces or hours), the price, the **HSN or SAC code** and the **GST rate**. Not sure which code applies? Our [HSN and SAC codes guide](/guides/hsn-and-sac-codes) explains how to find it.

## Step 4: Start a new invoice

Go to **Invoices** (under Sales) and press **Create invoice**. You can also press **New Invoice** at the top of any page.

${img("invoice-1-invoices-page", "The Invoices page with totals, filters and a Create invoice button")}
*The Invoices page shows what you have billed, what you have received and what is still outstanding.*

The new invoice form opens with the next invoice number already filled in.

${img("invoice-5-new-invoice", "The New Invoice form with customer, company, dates, place of supply and a summary panel")}
*The form on the left, and a live summary of tax and total on the right.*

## Step 5: Choose the customer

Open the **Customer** list and pick your customer. Bookwisely shows their address and GSTIN so you can check you picked the right one.

${img("invoice-6-choose-customer", "A customer selected on the invoice with their address and GSTIN shown")}
*Once you pick a customer, their address and GSTIN appear. If you billed them before, a "Repeat it" shortcut offers to copy the last invoice.*

If you have billed this customer before, a shortcut offers to **repeat the last invoice** in one tap. That is a big time saver for regular customers.

## Step 6: Check the dates and place of supply

Below the customer you will see:

- **Invoice date**, which is today by default
- **Due date**, set to 15 days later by default. Change it to match your terms.
- **Place of supply**

The place of supply decides the type of tax. Bookwisely shows a short note underneath, for example "Same state → CGST + SGST apply". When you sell to a customer in another state, switch the place of supply and the tax changes to IGST. Our guide to [CGST, SGST and IGST](/guides/cgst-sgst-igst-explained) explains the rule in plain language.

## Step 7: Add the items

Scroll to **Items**. Use **+ Add from my items** to pick from your catalogue. The name, HSN or SAC code, price and GST rate are filled in for you. Then change the quantity, and add a discount if you give one.

${img("invoice-7-add-items", "The Items section with two lines added, quantities, GST rates and a tax summary")}
*Pick items from your catalogue, set the quantity, and the CGST, SGST and total update live in the summary.*

Watch the **Summary** on the right as you work: the taxable value, CGST, SGST and the total update instantly, so you can see the full amount before you save. You can add extra charges such as delivery in **Additional charges**.

To add a one-off item that is not in your catalogue, press **Add another line** and type it in.

## Step 8: Record any payment you already received

If the customer has already paid some or all of it, enter the amount in **Amount received now** and choose how they paid (for example cash or UPI). Leave it blank if nothing has been paid yet.

Other useful options on the same panel:

- **Repeat this invoice automatically** for regular monthly billing
- **Signature**, to add your saved signature

## Step 9: Save it

At the bottom of the summary you have two buttons:

- **Save & send** saves the invoice and takes you straight to sending it, usually by WhatsApp.
- **Save invoice only** saves it without sending.

Before you save, give the totals one last look. For example, check that the GST rate on each line matches what you sell.

## Step 10: Send it and track it

Your invoice now appears in the Invoices list with its status: unpaid, partial, overdue or paid. From the row's icons you can view it, copy it, share it, download it or record a payment. Our guide to [sharing invoices, collecting UPI payments and following up](/blog/${D}) covers what to do next.

## Quick checklist for every invoice

1. The customer and their GSTIN are correct.
2. The place of supply matches where you are delivering.
3. Every line has the right GST rate (and HSN or SAC code if you use them).
4. The due date matches what you agreed.
5. The total on screen is the total you expected.

## Faster next time

Once your customers and items are saved, an invoice is: pick the customer, pick the items, change the quantities, save. If you would rather not type at all, read how [Smart fill creates an invoice from a WhatsApp message or a photo of a bill](/blog/${C}).

Want to practise first? Add sample data with the [Bookwisely demo account](/blog/${A}), then remove it in one tap. Or [open Bookwisely](/) and create your first real invoice free.
`,
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    slug: C,
    title: "Create a GST Invoice From a WhatsApp Message or Bill Photo",
    excerpt: "Stop retyping orders. Paste a WhatsApp message, or add a photo of a handwritten list or a bill, and Bookwisely's Smart fill reads out the customer, items and GST for you to check.",
    tags: ["smart fill", "whatsapp", "guide"],
    coverImage: `${SITE}/blog-images/smartfill-2-message.jpg`,
    seoTitle: "Create a GST Invoice From a WhatsApp Message (Smart Fill)",
    seoDescription: "Turn a WhatsApp order or a photo of a bill into a GST invoice with Bookwisely Smart fill. Step by step with screenshots, tips and what to check.",
    content: `Many small businesses take orders on WhatsApp: "Send 2 widgets and the consulting, bill it to Sharma Traders, due in 15 days." Then someone has to open an invoicing screen and type it all in again.

**Smart fill** removes that retyping. You paste the message (or add a photo of a handwritten list or a bill) and Bookwisely fills in the invoice for you. You always check it before saving.

All screenshots below use sample data.

## What Smart fill can read

- A **pasted WhatsApp message** or order text
- A **photo** of a handwritten list or a paper bill (JPG, PNG or WebP)
- A **PDF** of a bill (up to 5 MB)
- Your **voice**, if you would rather say it than type it

From that it picks out the customer, the items with quantities and prices, the GST rate and the due date, then fills in the invoice form.

## Step 1: Open a new invoice

Go to **Invoices** and press **Create invoice**. At the top of the form, next to Cancel, you will see **Smart fill**.

${img("smartfill-1-open", "The Smart fill window with an empty message box and an option to add a photo or PDF")}
*Press Smart fill. You can paste text, add a photo or PDF, or record your voice.*

## Step 2: Paste your message

Paste the WhatsApp message or order into **Message or order**. A message like this works well:

\`\`\`
Bill to Sharma Traders
2 x Blue Widget @ 500
Consulting - 5000
GST 18%, due in 15 days
\`\`\`

Not sure what to write? Press **Use an example** to drop in a sample and see how it behaves.

${img("smartfill-2-message", "The Smart fill window with a sample order message filled in")}
*Write it the way you would say it. Quantities, prices, GST and the due date can all be in the message.*

## Step 3: Fill the invoice

Press **Fill the invoice**. In a couple of seconds the form is filled in and a message appears: "Filled in from your message, please check every line before saving."

${img("smartfill-3-filled", "A new invoice filled in from the message, with the totals in the summary")}
*The customer, items, GST and due date are filled in. The summary on the right shows the total.*

If the customer already exists in your Parties list, Bookwisely picks the matching one instead of creating a duplicate.

## Step 4: Check every line

Smart fill is a helper, not a decision maker. Before you save, check:

- **The customer** is the right one.
- **Each item's name, quantity and price** match the order.
- **The GST rate** on each line is correct for what you sell.
- **The dates** make sense.

If anything is off, fix it right there in the form like any other invoice. Then save as normal. Our [step-by-step invoice guide](/blog/${B}) explains every field.

## Tips for better results

1. **Put one item per line.** "2 x Blue Widget @ 500" is easier to read than a long paragraph.
2. **Write the price** for each item, so there is nothing to guess.
3. **Mention the customer's name** the way it appears in your Parties list.
4. **Say the GST rate and due date** if you want them set ("GST 18%, due in 15 days").
5. **For photos, use good light** and keep the paper flat. A sharp photo reads much better than a blurry one.
6. **Check handwriting results most carefully.** Messy writing is the easiest thing to misread.

## Is my photo stored?

The photo or PDF is read to fill in the invoice. It is read and not stored. You can read more in our [privacy policy](/privacy-policy).

## When to use it, and when not to

Smart fill is great for repeat orders arriving on WhatsApp, a photo of a supplier's or shop's paper bill you want to turn into your own invoice, and busy days when typing is the slow part.

For a first invoice with a brand-new customer, it can be just as quick to use the normal form. You decide.

## If something looks wrong

- **The customer is empty or wrong.** Smart fill only picks a customer it can match. Choose the right one from the Customer list, or add them first on the Parties page.
- **A quantity or price is off.** Edit that line directly. Nothing is saved until you press Save.
- **The photo did not read well.** Take it again in better light, or type the order into the message box instead.
- **You want to start over.** Open Smart fill again and run it with a new message. It fills the form again.

Because you always review the invoice before it is saved, a wrong guess never reaches your customer.

## Then send it

Once you save, share the invoice by WhatsApp or email with a payment QR on it. Read [how to share an invoice and collect UPI payments](/blog/${D}).

Want to see it with no risk? Add sample data with the [Bookwisely demo account](/blog/${A}) and try Smart fill there, or [open Bookwisely](/) and try it on a real order.
`,
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    slug: D,
    title: "How to Share a GST Invoice, Collect UPI Payments and Follow Up",
    excerpt: "Making the invoice is half the job. Learn how to send it on WhatsApp, let customers pay with a UPI QR, and chase overdue bills politely, with screenshots of each step.",
    tags: ["payments", "upi", "guide"],
    coverImage: `${SITE}/blog-images/share-2-upi-qr.jpg`,
    seoTitle: "Share a GST Invoice and Collect UPI Payments Faster",
    seoDescription: "How to send a GST invoice on WhatsApp, add a UPI QR code and bank details, and follow up overdue payments with reminders. Step by step with screenshots.",
    content: `A GST invoice that sits unpaid is just a document. The money arrives when your customer can **see the invoice easily, pay in one tap and get a gentle nudge** if they forget.

This guide covers all three, using Bookwisely. Screenshots use sample data.

## Step 1: Add your UPI ID and bank details (once)

Open **Company** from the left menu and scroll to the payment section. Add your **UPI ID** (it looks like name@bank) and, if you like, your **bank account details**: account name, bank, account number, IFSC and branch.

Bookwisely checks the format. If a UPI ID or IFSC looks wrong, it tells you before you save, which saves you from sending customers to the wrong account.

${img("invoice-2-company", "The Company profile page where business details and payment details are saved")}
*Your company details sit at the top of the page. The payment section is further down.*

These details then appear on every invoice as a **payment QR code** and bank details.

## Step 2: Share the invoice

Open **Invoices**. Each invoice has a row of icons. Press the **Share** icon to send it. You can send it by WhatsApp or email, and the customer receives a link, so there are no attachments to download first.

${img("invoice-1-invoices-page", "The Invoices page with a row of actions for each invoice")}
*Each invoice row has quick actions: view, copy, share, download and more.*

If you are saving a new invoice, you can also press **Save & send** and go straight to sharing.

## Step 3: What your customer sees

The link opens a clean invoice page that works on any phone, with no app and no sign-in. It shows your business, the customer, the items, the tax split and the total, and a **Download PDF** button.

${img("share-1-customer-view", "The customer's view of an invoice with business details, items and a Download PDF button")}
*The customer's view of the invoice, with your details, the items, the GST split and a Download PDF button.*

## Step 4: Let them pay in one tap

Scroll down on the same page and your customer finds a **Pay** section with the amount still due, a **UPI QR code** they can scan with any UPI app, and your UPI ID and bank details.

${img("share-2-upi-qr", "The payment section showing a UPI QR code, UPI ID and bank details")}
*A UPI QR code and your bank details, right under the invoice. On a phone they can tap to open their UPI app.*

When a customer can pay in the same moment they read the invoice, bills get paid sooner.

## Step 5: Record the payment when it arrives

When the money lands, open the invoice and record the payment. You can record a **full or partial payment**, so a customer who pays half is marked partial, and the balance shows what is still due. The Invoices page keeps three numbers in view: **Billed**, **Received** and **Outstanding**, so you always know where you stand.

## Step 6: Follow up on late payments

Press **Follow-ups** at the top of the Invoices page. It gathers every invoice that is **overdue or due soon** into one list, with the amount, how late it is and how many reminders were already sent.

${img("share-3-follow-ups", "The Follow-ups list showing overdue and soon-due invoices with WhatsApp and email buttons")}
*One list of who to chase today. Press WhatsApp and the message and invoice link are already filled in.*

Press **WhatsApp** and WhatsApp opens with a polite message and the invoice link ready, so you only press send. If the customer has an email saved, you can send a reminder by email too.

## Step 7: Let reminders go out by themselves (Premium)

On the **Premium** plan you can turn on **automatic payment reminders** in your Company settings. Choose when they go out: some days before the due date, on the due date, and after it, with a gap between repeats and a maximum number of reminders. Customers get a polite nudge without you lifting a finger.

## A simple routine that gets invoices paid

1. **Send the invoice the same day** you deliver.
2. **Set a clear due date**, for example 7 or 15 days.
3. **Include the UPI QR.** It removes the "I'll pay later" delay.
4. **Open Follow-ups each morning.** It takes a minute.
5. **Record payments as they arrive**, so the list only shows what is really pending.

## Common questions

**Does my customer need an account?** No. They open the link and pay or download the PDF.

**Can I accept part payments?** Yes. Record the amount received and the invoice shows as partial with the balance still due.

**Is the QR code safe to share?** It carries your UPI ID and the amount. Check the UPI ID on your Company page before sending your first invoice.

## Keep going

- New to Bookwisely? Try it risk free with the [demo account](/blog/${A}).
- Haven't made an invoice yet? Follow the [step-by-step guide](/blog/${B}).
- Save typing by creating invoices from [WhatsApp messages with Smart fill](/blog/${C}).

When you are ready, [open Bookwisely](/) and send your first invoice.
`,
  },
];

POSTS.push(...MORE);

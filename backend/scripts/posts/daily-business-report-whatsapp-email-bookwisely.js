// One blog article. Publish it with:  node scripts/publish-post.js scripts/posts/daily-business-report-whatsapp-email-bookwisely.js
// (add --dry first to check it without touching the database)

const SITE = "https://bookwisely.in";
const img = (name, alt) => `![${alt}](${SITE}/blog-images/${name}.jpg)`;

export default {
  slug: "daily-business-report-whatsapp-email-bookwisely",
  title: "Your Daily Business Report on WhatsApp and Email: Know Who Owes You Before the Day Starts",
  excerpt: "Bookwisely can send you a short report every morning: what you received and billed yesterday, what is still to collect, who is late and what falls due today. Here is how it works, what is in it and how to switch it on.",
  tags: ["daily report", "payments", "bookwisely features"],
  coverImage: `${SITE}/blog-images/share-3-follow-ups.jpg`,
  seoTitle: "Daily Business Report on WhatsApp & Email | Bookwisely",
  seoDescription: "Get a daily summary of payments received, invoices billed, overdue customers and dues for today on WhatsApp or email. See what is in it and how to turn it on.",
  authorName: "Bookwisely Team",
  content: `Most small business owners open their books to answer the same few questions: *Did money come in yesterday? Who still owes me? Who is late? Is anything due today?*

The Bookwisely **Daily summary** answers those four questions in one short message, before you open a single report. This guide shows what is in it, where it comes from and how to turn it on.

> The Daily summary is part of the **Premium** plan. See [what each plan includes](/blog/bookwise-premium-plan-features-and-price).

## What the daily report tells you

Every summary has the same simple layout, so you can read it in ten seconds:

- **Received yesterday:** the payments recorded the day before, with how many there were
- **Billed yesterday:** the invoices you issued the day before
- **Still to collect:** everything unpaid, and across how many invoices
- **Overdue:** the amount that is past its due date, with the **three biggest late customers** and how many days late each one is
- **Due today:** invoices that must be paid today

If nothing is overdue and nothing is open, it simply says you are all caught up.

Here is what one looks like (the names and amounts are only an example):

\`\`\`
Good morning, Anil! Your Bookwise summary for Tuesday, 8 Dec

💰 Received yesterday: ₹12,000 (2 payments)
🧾 Billed yesterday: ₹35,400 (3 invoices)
⏳ Still to collect: ₹1,48,200 across 9 invoices
⚠️ Overdue: ₹26,500 (3 invoices)
   • Patel Industries: ₹14,000, 6 days late
   • Rao Enterprises: ₹8,500, 3 days late
   • Shah Traders: ₹4,000, 2 days late
📅 Due today: 2 invoices (₹9,800)
\`\`\`

## Where the numbers come from

This part matters, so we want to be clear about it. **The numbers in the daily report are worked out from your own invoices and payments.** They are not guessed or estimated by an AI. The report is built the same way every time, so the figure you see in the app, in the email and on WhatsApp is the same.

A few details that keep it accurate:

- Cancelled invoices are left out
- Demo invoices are never counted
- Credit notes are not counted as money received
- Dates follow Indian time, so "yesterday" means yesterday in India

Where does AI come in? In the next guide we cover [asking your books questions](/blog/ask-your-books-by-voice-hindi-english), where an AI assistant phrases an answer in plain language, still using only your own figures.

## How to turn it on

1. Open **Settings** from your profile menu.
2. Choose the **Daily summary** tab.
3. You will see today's summary straight away, so you can check it looks right.
4. Press **Send to my WhatsApp** to share it, or switch on **Email me this every morning**.

### On WhatsApp

The **Send to my WhatsApp** button opens WhatsApp with the summary already written, addressed to the phone number saved in your profile. You press send yourself, so nothing goes out on its own. You can also forward the message to a partner or to the person who follows up on payments.

### By email

Switch on **Email me this every morning** and the summary arrives around **8 am**. It is sent at most once a day. If there is nothing to report, for example a brand new account with no invoices, the email is skipped, so your inbox does not fill with empty messages. Only the account owner can switch the email on or off.

## A simple morning routine

Here is how owners use it:

1. **Read the summary** with your first cup of tea.
2. **Look at Overdue.** Call or message the top three customers. If you have not set up reminders yet, our guide on [sharing an invoice and following up](/blog/share-gst-invoice-collect-upi-payment-follow-up) shows how.
3. **Check Due today** and keep your phone near for those payments.
4. **Compare Received with Billed.** If you billed a lot and received little, collection needs your attention this week.

The **Follow-ups** window on the Invoices page is a good next step. It lists the customers to chase, and WhatsApp opens with the message and invoice link already filled in.

${img("share-3-follow-ups", "The Follow-ups window in Bookwisely listing overdue invoices with a WhatsApp button for each")}

Five minutes of this each morning replaces the weekly "let me go through all the invoices" job that most people keep putting off.

## Frequently asked questions

**Is the daily report written by AI?**
No. The figures are calculated from your invoices and payments. This keeps the report exact. AI is used for [Ask your books](/blog/ask-your-books-by-voice-hindi-english), and even there the numbers come from your records.

**What time does the email arrive?**
Around 8 am India time, once a day.

**Can my staff receive it?**
The email goes to the account owner. You can share the WhatsApp version with anyone.

**Why did I not get an email today?**
The email is skipped when there is nothing to report. It also needs the Premium plan to be active.

**Does it include purchases and expenses?**
The daily summary focuses on what customers owe you. For spending, ask a question such as "What did I spend this month?" in Ask your books.

**Can I turn it off?**
Yes. Switch the email off in Settings, any time. The WhatsApp share only happens when you press the button.

## Try it

Open **Settings → Daily summary** to see yours now. If you are new, [create your first invoice](/blog/how-to-create-a-gst-invoice-in-bookwise-step-by-step) and your summary will start to fill in.
`,
};

// One blog article. Publish it with:  node scripts/publish-post.js scripts/posts/ask-your-books-10-questions-solve-money-problems.js
// (add --dry first to check it without touching the database)

const SITE = "https://bookwisely.in";
const img = (name, alt) => `![${alt}](${SITE}/blog-images/${name}.jpg)`;

export default {
  slug: "ask-your-books-10-questions-solve-money-problems",
  title: "10 Questions to Ask Your Books: Solve Cash Flow and GST Problems in Minutes",
  excerpt: "Late payments, unclear GST, rising costs: most money problems start with a question you cannot answer fast. Here are 10 plain questions to ask Bookwisely, what each one tells you and what to do next.",
  tags: ["ask your books", "cash flow", "gst"],
  coverImage: `${SITE}/blog-images/voice-3-ask-books.jpg`,
  seoTitle: "10 Questions to Ask Your Books About Cash Flow & GST",
  seoDescription: "Ten simple questions to ask Bookwisely: who owes you, what is overdue, how much GST you owe, what you spent and who your best customers are, with the next step for each.",
  authorName: "Bookwisely Team",
  content: `A money problem in a small business usually begins as a question you cannot answer quickly. *Why is there no cash this week? How much GST will I have to pay? Who should I call first?*

With **Ask your books** you can type or speak these questions to Bookwisely and get a short answer from your own invoices. Below are ten that solve real problems, what each answer tells you and what to do about it.

> Ask your books is part of the **Premium** plan. For how it works, including using your voice in Hindi or English, read [Ask your books by voice](/blog/ask-your-books-by-voice-hindi-english).

Press the **Ask** button at the top of the page, then try these.

${img("voice-3-ask-books", "The Ask your books window with example questions to tap")}

## Cash flow questions

### 1. Who owes me the most?

An answer looks like this (the names and amounts are only an example):

\`\`\`
You are owed ₹1,48,200 across 9 invoices. The biggest:
1. Patel Industries: ₹52,000
2. Rao Enterprises: ₹31,500
3. Shah Traders: ₹18,700
\`\`\`

You get the total you are owed and a ranked list of the biggest balances. **What to do:** start your calls from the top of the list. One large customer paying can change your whole week.

### 2. What is overdue?

\`\`\`
3 invoices are overdue, ₹26,500 in all:
• Patel Industries, INV/2026/0012: ₹14,000 (6 days late)
• Rao Enterprises, INV/2026/0015: ₹8,500 (3 days late)
• Shah Traders, INV/2026/0018: ₹4,000 (2 days late)
\`\`\`

This lists the late invoices, the amount in each and how many days late it is. **What to do:** send a reminder today for anything more than a week late. Our guide on [sharing an invoice and following up](/blog/share-gst-invoice-collect-upi-payment-follow-up) shows how to add a payment link and a UPI QR code so late customers can pay in seconds.

### 3. How much do I still have to collect?

Ask *"How much is outstanding?"* and you get the total unpaid amount, and how much of it is already past its due date. **What to do:** compare it with your bills for the month. If the unpaid amount is bigger than what you must pay out, collection is your priority.

### 4. How much did I bill and receive this month?

You see what you invoiced, how many invoices that was, and what has actually come in, with last month for comparison. **What to do:** a big gap between billed and received means you are selling well but not collecting well.

## Customer questions

### 5. Who are my best customers?

It ranks your top customers by the amount billed this financial year. **What to do:** thank them, offer them your fastest service and make sure they never wait for an invoice.

### 6. Is one customer too big a part of my sales?

Read the ranking from question 5 against your total. If one name makes up most of your billing, you depend on them too much. **What to do:** look for two or three more regular customers.

## Spending and GST questions

### 7. What did I spend this month?

You get the total and the biggest categories, with last month's total next to it. **What to do:** find the category that grew and ask whether it needed to.

### 8. How much GST do I owe this month?

It shows the GST you charged, the input credit you have, and a rough amount payable. **What to do:** set that money aside now, so the return deadline is not a surprise. This is an **estimate** from the records in Bookwisely, so confirm the final figures with your CA and the GST portal. Our [monthly reconciliation checklist](/blog/gst-invoice-reconciliation-monthly-checklist-small-business) helps you tie it out.

### 9. Why is my GST payable high this month?

Ask it in your own words. If you have recorded few purchases or expenses, your input credit is low and your payable is high. **What to do:** add the purchase bills you have not entered yet, then ask question 8 again.

### 10. What should I look at first today?

Combine the answers: start with **What is overdue?**, then **How much GST do I owe?**. For a regular start of day, switch on the [daily business report](/blog/daily-business-report-whatsapp-email-bookwisely) so the key figures reach you every morning.

## Tips for better answers

- **Keep it short.** One question at a time works best.
- **Ask in plain words.** "Who has not paid me?" is fine.
- **Check important figures.** Answers come from your records, so they are only as complete as the invoices, payments and expenses you have entered.
- **Ask again if it misses.** Reword the question or tap one of the examples.
- **Use your voice** when you are busy. See [how to ask by voice](/blog/ask-your-books-by-voice-hindi-english).

## Frequently asked questions

**Where do the answers come from?**
From your own invoices, payments, expenses and purchases in Bookwisely. The numbers are calculated from these records. The assistant only writes the answer in plain words.

**Can Ask your books fix problems for me?**
It helps you see the problem and what to do next. It does not change your data, send reminders or file returns.

**Is the GST figure what I will pay?**
No. It is a quick estimate for planning. Your CA or the GST portal gives the final amount.

**What if I have no invoices yet?**
It will tell you there is nothing to answer from. [Create your first invoice](/blog/how-to-create-a-gst-invoice-in-bookwise-step-by-step) and ask again.

**Can I ask about one particular customer?**
Try it, for example "How much does a customer owe me?" with their name. If the answer is not clear, open the Parties page for the full history.

## Try it today

Open Bookwisely, press **Ask**, and start with *"What is overdue?"*.
`,
};

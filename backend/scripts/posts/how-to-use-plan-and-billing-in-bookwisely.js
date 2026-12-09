// One blog article. Publish it with:  node scripts/publish-post.js scripts/posts/how-to-use-plan-and-billing-in-bookwisely.js
// (add --dry first to check it without touching the database)

const SITE = "https://bookwisely.in";
const img = (name, alt) => `![${alt}](${SITE}/blog-images/${name}.jpg)`;

export default {
  slug: "how-to-use-plan-and-billing-in-bookwisely",
  title: "How to Use Plan & Billing in Bookwisely: Check, Renew or Change Your Plan",
  excerpt: "See which plan you are on, how many days are left and how many invoices you have used, then renew or upgrade in a minute. A step-by-step guide to the Plan & billing page, coupons, receipts and payment history.",
  tags: ["billing", "plans", "how to"],
  coverImage: `${SITE}/blog-images/billing-1-plan-overview.jpg`,
  seoTitle: "How to Use Plan & Billing in Bookwisely | Renew or Upgrade",
  seoDescription: "Check your plan, expiry date and invoice usage, apply a coupon, renew or upgrade with UPI or card, and find your payment history. A step-by-step guide.",
  authorName: "Bookwisely Team",
  content: `Every Bookwisely account has a plan, and the plan decides how many invoices you can create, how many team members you can add and which tools are switched on. The **Plan & billing** page is where you see all of that in one place, and where you renew or change your plan.

This guide walks through the page from top to bottom, using a real account on the Premium plan.

## Where to find Plan & billing

Open the left menu and choose **Plan & billing** under **Account**. You can also click the small plan label at the bottom of the left menu, such as **Premium plan**. Both take you to the same page.

## Read your subscription card

The first card tells you exactly where you stand.

${img("billing-1-plan-overview", "The Plan & billing page showing a Premium plan, subscription dates, time left, last payment and usage bars")}

- **Plan and status.** The plan name sits next to a badge: **Active** while you are paid up, **Expired** after the end date, or **Free forever** on the Free plan. Under it you see whether the plan is monthly or yearly and that it was paid through Razorpay.
- **Subscribed on, Expires on and Time left.** These three boxes show when your plan started, when it ends and how many days remain. The bar underneath shows how far through the period you are.
- **Last payment.** The amount and the date of your latest payment, with a **Share receipt** link that opens WhatsApp with a ready message saying the payment was received and until when the plan is valid.
- **Usage.** Three bars show your invoices (used out of your limit, and when the count resets), your team members (seats used and seats left) and whether recurring invoices are included.

If your plan ends within seven days, a warning note appears and reminds you to renew. If it has already ended, a notice tells you that the Free limits apply again until you renew.

## See which tools your plan includes

Scroll down to **Tools in your plan**. Every tool that is part of your plan has a tick. A tool that is not included shows a lock and the name of the plan that unlocks it, so you always know what an upgrade would add.

${img("billing-2-tools-and-plans", "The Tools in your plan list and the Change or renew your plan section with a Monthly and Yearly toggle and a coupon box")}

For a plain list of what each plan includes, see [Premium plan features and price](/blog/bookwise-premium-plan-features-and-price) or the [pricing page](/billing).

## Change or renew your plan

The section called **Change or renew your plan** is where you pay. Only the **account owner** can buy or change a plan, so for anyone else the buy buttons are switched off and a note explains why.

1. **Choose Monthly or Yearly.** The Yearly option shows how much you save compared with paying every month.
2. **Choose your currency.** Pick **₹ India (INR)** or **$ Outside India (USD)**.
3. **Add a coupon if you have one.** Type the code in the box and press **Apply**. Each plan card then shows how much the coupon saves. If the code does not work, the card tells you why.
4. **Press the button on the plan card.** It reads **Buy Standard** or **Buy Premium**, or **Renew** when it is your current plan, and it shows the price you will pay.
5. **Pay in the Razorpay window.** You can pay by UPI, card, net banking or wallet. The page notes that your card details never touch Bookwisely's servers.

${img("billing-3-compare-plans", "The Free, Standard and Premium plan cards with their features and the Renew Premium button")}

Good to know:

- **Renewing early does not waste days.** The new period is added after your current end date, so nothing is lost.
- **The Free card** says *Included for everyone*, and a plan lower than yours says *Included in your plan*. These buttons are switched off because there is nothing to buy.
- **Buying takes effect straight away.** Your expiry date at the top of the page updates as soon as the payment goes through.

## Find your payment history

At the bottom of the page, **Payment history** lists every plan payment with its date, plan, period, payment ID and amount. It is shown to the account owner and to admins, and it is the place to look when your accountant asks for a record of what you paid.

${img("billing-4-payment-history", "The Payment history table with date, plan, period, payment ID and amount")}

## Frequently asked questions

**Who can buy or change the plan?**
Only the account owner. Other people can see the plan, but the buy buttons are switched off for them.

**What happens when my plan ends?**
The page shows an *Expired* badge and a notice, and the Free limits apply again until you renew. Renew from the same page whenever you are ready.

**Can I switch from monthly to yearly?**
Yes. Choose **Yearly** on the plan card and pay. The plan card shows what you save against twelve monthly payments.

**Where do I find a receipt?**
Use **Share receipt** next to your last payment, or open **Payment history** for the full list.

**Does Bookwisely keep my card details?**
No. Payments are handled by Razorpay, and the page states that your card details never touch Bookwisely's servers.

## Try it

Open **Plan & billing** from the left menu and check your expiry date today. If you are still deciding between plans, read [what Premium includes](/blog/bookwise-premium-plan-features-and-price) first.
`,
};

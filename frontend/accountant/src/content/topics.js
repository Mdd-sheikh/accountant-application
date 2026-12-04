// Search landing pages: each answers one thing people type into Google, using only what Bookwisely really does.
// Tokens in the text are filled in from the live plan prices: {std} = Standard monthly price, {prem} = Premium monthly price.

import { MORE_TOPICS } from "./topics-more";

const BASE_TOPICS = [
  {
    slug: "free-gst-billing-software",
    path: "/free-gst-billing-software",
    metaTitle: "Free GST Billing Software for Small Business | Bookwisely",
    metaDescription: "Start free with Bookwisely: GST invoices, PDF, WhatsApp sharing and a UPI QR code for small businesses in India. No card needed. Upgrade only when you need more.",
    eyebrow: "Free GST billing software",
    h1: "Free GST billing software for small businesses in India",
    lead: "Bookwisely has a free plan that gives you proper GST invoices, PDF download and WhatsApp sharing, with no card and no time limit. Try it with real customers, then upgrade only if you need more.",
    sections: [
      {
        title: "What you get on the free plan",
        bullets: [
          "10 invoices in total for one user, with no expiry date on the plan",
          "GST tax invoices with CGST, SGST and IGST worked out from the place of supply",
          "Quotations, proforma invoices, delivery challans, credit notes and sales returns",
          "PDF download, and sharing by WhatsApp or email with a link your customer opens without an account",
          "A UPI QR code and your bank details on the invoice so customers can pay from any UPI app",
          "Customers, items with HSN or SAC codes, GST rates and stock",
          "One-tap follow-ups for overdue invoices, repeat last invoice, and a demo mode with sample data",
        ],
      },
      {
        title: "What the free plan does not include",
        paragraphs: [
          "The free plan is limited to 10 invoices in total, so it suits trying Bookwisely or a very small business. It has no team members, recurring invoices, GST filing figures or Smart fill. Those come with Standard ({std} a month) and Premium ({prem} a month). You can compare them on the pricing page and switch whenever you like.",
        ],
      },
      {
        title: "Who it is for",
        bullets: [
          "Shops, traders and wholesalers who bill customers every day",
          "Freelancers and consultants who invoice clients each month",
          "Anyone moving away from Excel or handwritten bills who wants GST done correctly",
        ],
      },
    ],
    steps: [
      "Open bookwisely.in and sign in with Google, or with an email and password.",
      "Add your business details, GSTIN and logo once.",
      "Add a customer and the items you sell, with HSN or SAC codes and GST rates.",
      "Create the invoice, download the PDF or share it on WhatsApp, and record the payment when it arrives.",
    ],
    faq: [
      { q: "Is Bookwisely really free?", a: "Yes, there is a free plan with 10 invoices in total for one user. It has no card requirement and no expiry. Paid plans add more invoices and smarter tools." },
      { q: "Do I need a card to sign up?", a: "No. You can start on the free plan without adding a card." },
      { q: "Can I use the free plan for GST invoices?", a: "Yes. Free invoices are full GST tax invoices with CGST, SGST or IGST, HSN or SAC codes, and a PDF you can download." },
      { q: "What happens after 10 invoices?", a: "You can keep your data and upgrade to a paid plan to create more. Nothing is deleted when you reach the limit." },
    ],
    links: [
      { to: "/billing", label: "Compare plans and prices" },
      { to: "/gst-invoice-generator", label: "GST invoice generator" },
      { to: "/blog/free-gst-billing-software-for-pc-and-mobile", label: "Free GST billing software: 8 things to check before you choose" },
      { to: "/blog/how-to-create-a-demo-account-in-bookwise", label: "Try the demo account" },
    ],
  },

  {
    slug: "gst-invoice-generator",
    path: "/gst-invoice-generator",
    metaTitle: "GST Invoice Generator Online: PDF and WhatsApp | Bookwisely",
    metaDescription: "Create a GST tax invoice online in under a minute with CGST, SGST or IGST, HSN codes, amount in words and a UPI QR code. Download a PDF or share on WhatsApp. Free to start.",
    eyebrow: "GST invoice generator",
    h1: "GST invoice generator: create a tax invoice online in a minute",
    lead: "Pick a customer and items and Bookwisely builds a GST tax invoice with the right tax split, the amount in words and a UPI QR code. Download the PDF or send it on WhatsApp.",
    sections: [
      {
        title: "What a GST invoice must show",
        paragraphs: ["A valid GST tax invoice carries a few details that people often forget. Bookwisely fills in or prompts for each of them so you do not miss one."],
        bullets: [
          "Your business name, address and GSTIN",
          "A unique invoice number in a running series, and the invoice date",
          "The customer's name and address, and their GSTIN if they have one",
          "A description of each item or service, with its HSN or SAC code, quantity and rate",
          "The taxable value, the GST rate, and the tax amount shown as CGST and SGST, or as IGST",
          "The place of supply, the total, and the amount in words",
          "Your signature or digital signature",
        ],
      },
      {
        title: "CGST, SGST or IGST: worked out for you",
        paragraphs: [
          "If you and your customer are in the same state, the tax is split into CGST and SGST. If they are in another state, it is charged as IGST. Bookwisely decides this from the place of supply and shows a short note under the totals, so you can check it before you save.",
        ],
      },
      {
        title: "More than a one-off generator",
        bullets: [
          "Invoice numbers run in a series without gaps. Cancel an invoice instead of deleting it.",
          "Three invoice designs, your logo, your signature and your brand colour",
          "Customers, items, stock and a ledger, so you never retype the same details",
          "Part payments, overdue reminders and one-tap follow-ups",
        ],
      },
    ],
    steps: [
      "Sign in at bookwisely.in and add your company details and GSTIN once.",
      "Choose a customer and add items. HSN or SAC codes and GST rates are saved with each item.",
      "Check the tax split and the total, then save the invoice.",
      "Download the PDF, or share the invoice link by WhatsApp or email.",
    ],
    faq: [
      { q: "Is the GST invoice generator free?", a: "You can start free. The free plan includes 10 invoices in total, with GST tax invoices, PDF download and WhatsApp sharing." },
      { q: "Does it calculate CGST, SGST and IGST?", a: "Yes. It uses the place of supply: the same state gives CGST plus SGST, another state gives IGST." },
      { q: "Can I add HSN or SAC codes?", a: "Yes. Every item can carry an HSN or SAC code, a GST rate and a unit." },
      { q: "Does Bookwisely file my GST returns?", a: "No. It gives you GSTR-1 and GSTR-3B figures as a helper on paid plans. You file on the GST portal, ideally with your CA. Bookwisely is a tool and not tax or legal advice." },
    ],
    links: [
      { to: "/guides/what-is-a-gst-invoice", label: "What is a GST invoice?" },
      { to: "/guides/cgst-sgst-igst-explained", label: "CGST, SGST and IGST explained" },
      { to: "/guides/hsn-and-sac-codes", label: "HSN and SAC codes" },
      { to: "/guides/gst-invoice-numbering-rules", label: "Invoice numbering rules" },
    ],
  },

  {
    slug: "whatsapp-gst-invoice",
    path: "/whatsapp-gst-invoice",
    metaTitle: "Create a GST Invoice from a WhatsApp Message | Bookwisely",
    metaDescription: "Paste a WhatsApp order, photo of a bill or your voice and get a ready GST invoice. Send it back on WhatsApp with a UPI QR code. Smart fill on Standard and Premium.",
    eyebrow: "WhatsApp GST invoice",
    h1: "Create a GST invoice from a WhatsApp message",
    lead: "Customers order on WhatsApp, so billing should start there too. Paste the message into Bookwisely and it fills in the customer, items and quantities. You check it, save it, and send it back on WhatsApp.",
    sections: [
      {
        title: "How Smart fill works",
        paragraphs: [
          "Smart fill reads the order message you paste, or a photo or PDF of a bill (up to 5 MB), and drafts the invoice. It matches customers and items you already saved, so you do not get duplicates. You always review the invoice before it is saved. Photos are read and not stored.",
        ],
      },
      {
        title: "Three ways to start an invoice",
        bullets: [
          "Paste a WhatsApp message such as \"Bill Sharma Traders: 2 blue widgets at 500, consulting 5000, GST 18%\"",
          "Add a photo or PDF of a handwritten list or paper bill",
          "Speak the invoice in English or Hindi, up to 60 seconds (Premium). Recordings are not stored.",
        ],
      },
      {
        title: "Send it back on WhatsApp",
        paragraphs: [
          "Every invoice has a share link. Your customer opens it without an account and sees the invoice, a Download PDF button and a UPI QR code with your bank details, so they can pay from any UPI app. Sharing by WhatsApp and email is on every plan, including Free. Smart fill is on Standard ({std} a month) and Premium ({prem} a month).",
        ],
      },
    ],
    steps: [
      "Open a new invoice in Bookwisely and press Smart fill.",
      "Paste the WhatsApp order, or add a photo of the bill.",
      "Check the customer, items, quantities and GST, and fix anything that looks off.",
      "Save, then share the link on WhatsApp. Use Follow-ups later to chase the payment.",
    ],
    faq: [
      { q: "Can I create a GST invoice from a WhatsApp message?", a: "Yes. Paste the order message into Smart fill and Bookwisely drafts the invoice for you to review. Smart fill is on the Standard and Premium plans." },
      { q: "Can I send the invoice on WhatsApp?", a: "Yes, on every plan. You share a link that opens without an account and shows a PDF button and a UPI QR code." },
      { q: "Does it work with a photo of a bill?", a: "Yes. Add a photo or PDF up to 5 MB and Bookwisely reads it. You review the invoice before saving, and photos are not stored." },
      { q: "Can I create an invoice by speaking?", a: "Yes, on Premium, in English or Hindi, for up to 60 seconds. Recordings are not stored." },
    ],
    links: [
      { to: "/blog/create-gst-invoice-from-whatsapp-message-smart-fill", label: "Step-by-step: Smart fill with a WhatsApp message" },
      { to: "/blog/create-gst-invoice-from-photo-of-a-bill", label: "Step-by-step: invoice from a photo of a bill" },
      { to: "/blog/create-gst-invoice-by-speaking-hindi-english", label: "Step-by-step: invoice by voice" },
      { to: "/blog/share-gst-invoice-collect-upi-payment-follow-up", label: "Share an invoice and collect UPI payments" },
    ],
  },

  {
    slug: "bookwisely-invoice",
    path: "/bookwisely-invoice",
    metaTitle: "Bookwisely Invoice: GST Invoicing Software | bookwisely.in",
    metaDescription: "Bookwisely at bookwisely.in is GST billing and invoicing software for small businesses and freelancers in India. Plans, features, pricing and how it works.",
    eyebrow: "About Bookwisely invoice",
    h1: "Bookwisely invoice: GST invoicing software for India",
    lead: "Bookwisely, at bookwisely.in, is a web app for GST billing. You create GST invoices from a message, a photo of a bill or your voice, share them with a UPI QR code and track who has paid.",
    sections: [
      {
        title: "What Bookwisely is",
        paragraphs: [
          "Bookwisely is invoicing and billing software made for India: GSTIN, HSN and SAC codes, CGST, SGST and IGST, rupees, UPI and WhatsApp. It is for small shops, traders, freelancers, consultants and service businesses.",
          "It is not appointment-booking software. If you were looking for a booking or scheduling product with a similar name, that is a different company. This site is bookwisely.in.",
        ],
      },
      {
        title: "Plans and prices",
        bullets: [
          "Free: 10 invoices in total, one user",
          "Standard: {std} a month. 100 invoices a month, 2 team members, recurring invoices, Smart fill, GST filing helper, insights and invoice design",
          "Premium: {prem} a month. Unlimited invoices, 10 team members, voice invoicing, Ask your books, bank import, automatic reminders and a read-only accountant link",
          "Yearly billing saves two months. Coupons can be applied at checkout.",
          "Customers outside India are billed in US dollars by international card",
        ],
      },
      {
        title: "Where to go next",
        paragraphs: ["Open the pricing page to compare plans, read the guides to learn GST invoicing, or start free with the demo account. Support is at support@bookwisely.in."],
      },
    ],
    steps: [
      "Go to bookwisely.in and sign in with Google or an email and password.",
      "Try the demo account to see a sample customer, items and invoice.",
      "Add your own business details and create your first invoice.",
      "Upgrade from the Plan & billing page whenever you need more.",
    ],
    faq: [
      { q: "What is Bookwisely?", a: "Bookwisely is GST billing and invoicing software at bookwisely.in for small businesses and freelancers in India." },
      { q: "Is Bookwisely the same as other products called BookWisely?", a: "No. This is the GST invoicing app at bookwisely.in. It is not appointment-booking or scheduling software." },
      { q: "How much does Bookwisely cost?", a: "There is a free plan. Standard is {std} a month and Premium is {prem} a month. Yearly plans save two months." },
      { q: "Can I use Bookwisely outside India?", a: "Yes, you can open it from anywhere and pay in US dollars. The tax features follow Indian GST rules, so it is best for businesses that invoice customers in India." },
    ],
    links: [
      { to: "/billing", label: "Pricing" },
      { to: "/gst_billing", label: "All features" },
      { to: "/guides", label: "GST guides" },
      { to: "/contact", label: "Contact us" },
    ],
  },
];

export const TOPICS = [...BASE_TOPICS, ...MORE_TOPICS].map((t) => ({ ...t, glance: t.slug === "bookwisely-invoice" || t.slug === "bookwisely-login" }));

export const topicBySlug = (slug) => TOPICS.find((t) => t.slug === slug);

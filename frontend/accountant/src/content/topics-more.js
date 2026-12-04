// More search landing pages, one per thing people type into Google (taken from Google's own search suggestions).
// Same rules as topics.js: only what Bookwisely really does. {std} and {prem} become the live monthly prices.

export const MORE_TOPICS = [
  {
    slug: "gst-bill-maker-online",
    path: "/gst-bill-maker-online",
    metaTitle: "GST Bill Maker Online: Make a GST Bill Free | Bookwisely",
    metaDescription: "Make a GST bill online in under a minute: add the customer and items, get CGST, SGST or IGST worked out, then download a PDF or send it on WhatsApp. Free to start.",
    eyebrow: "GST bill maker online",
    h1: "GST bill maker online: make a GST bill in under a minute",
    lead: "If you write bills by hand or in Excel, Bookwisely does the maths and the layout for you. Add the customer and the items, check the tax, and download the bill or send it on WhatsApp.",
    sections: [
      {
        title: "A GST bill without the calculator",
        bullets: [
          "Pick a saved customer, or add a new one with their GSTIN",
          "Add items from your list. Price, GST rate, HSN or SAC code and unit are remembered",
          "CGST and SGST, or IGST, are worked out from the place of supply",
          "The total and the amount in words are filled in for you",
          "Add a discount, part payment or a note, and your bank and UPI details appear on the bill",
        ],
      },
      {
        title: "Bills your customers can pay straight away",
        paragraphs: [
          "Every bill has a share link. Your customer opens it without an account, downloads the PDF and pays from any UPI app using the QR code on it. Sharing by WhatsApp and email is on every plan, including the free one.",
        ],
      },
      {
        title: "Gst bill, invoice, quotation or challan",
        paragraphs: [
          "Bookwisely makes tax invoices, quotations, proforma invoices, delivery challans, credit notes and sales returns. Each has its own numbering series, so the numbers stay in order.",
        ],
      },
    ],
    steps: [
      "Sign in at bookwisely.in. The free plan needs no card.",
      "Add your business details and GSTIN once.",
      "Add your customer and items, then create the bill.",
      "Download the PDF or send it on WhatsApp, and record the payment when it comes in.",
    ],
    faq: [
      { q: "Can I make a GST bill online for free?", a: "Yes. The free plan includes 10 invoices in total, with full GST tax invoices, a PDF download and WhatsApp sharing." },
      { q: "Is it a GST bill maker app?", a: "Bookwisely is a web app that works in the browser on a phone, tablet or computer, with nothing to install. See the Android and iPhone page for how to add it to your home screen." },
      { q: "Does it work for shops and wholesalers?", a: "Yes. It suits shops, traders, wholesalers, freelancers and service businesses that issue GST invoices. It is not a barcode counter or restaurant system." },
    ],
    links: [
      { to: "/gst-invoice-generator", label: "GST invoice generator" },
      { to: "/gst-invoice-format", label: "GST invoice format and fields" },
      { to: "/billing", label: "Pricing" },
    ],
  },

  {
    slug: "gst-invoice-format",
    path: "/gst-invoice-format",
    metaTitle: "GST Invoice Format: Fields, Example and PDF | Bookwisely",
    metaDescription: "The GST invoice format explained: every mandatory field, how CGST, SGST and IGST appear, the invoice number rule and a ready PDF layout you can generate free.",
    eyebrow: "GST invoice format",
    h1: "GST invoice format: what to include, with a ready PDF layout",
    lead: "A GST tax invoice needs specific details. Here is what the format must show, how the tax lines look, and how to get the layout as a PDF without building it in Excel or Word.",
    sections: [
      {
        title: "Mandatory fields in a GST tax invoice",
        paragraphs: ["These are the details the GST rules ask for on a tax invoice. Always confirm the current rules for your case with your CA, as some fields depend on your turnover and the type of sale."],
        bullets: [
          "Supplier name, address and GSTIN",
          "A consecutive invoice number, unique for the financial year, of up to 16 characters (letters, numbers, a hyphen or a slash)",
          "The date of issue",
          "The recipient's name, address and GSTIN if they are registered, plus the delivery address if different",
          "A description of each item or service, with its HSN or SAC code, quantity and unit",
          "The taxable value after any discount",
          "The GST rate and the tax amount, shown as CGST and SGST (same state) or IGST (another state), and cess where it applies",
          "The place of supply with the state name, and whether tax is payable under reverse charge",
          "The total invoice value, and the signature or digital signature of the supplier",
        ],
      },
      {
        title: "How the tax lines look",
        paragraphs: [
          "For a sale within your state, the tax is split into two equal lines: CGST and SGST. For a sale to another state, it is one IGST line at the full rate. For example, 18% GST on a taxable value of ₹10,000 is ₹900 CGST plus ₹900 SGST, or ₹1,800 IGST, giving a total of ₹11,800.",
        ],
      },
      {
        title: "Skip the template: generate the format as a PDF",
        bullets: [
          "Bookwisely fills every field above from your saved business, customer and item details",
          "Three invoice designs with your logo, signature and brand colour",
          "Invoice numbers run in a series without gaps, and demo invoices use their own series",
          "Download the PDF or share it on WhatsApp or email",
        ],
        paragraphs: ["Bookwisely creates PDF invoices. If you use an Excel or Word template today, you can move to a PDF invoice with the same fields and stop re-typing the tax maths."],
      },
    ],
    steps: [
      "Add your company details and GSTIN in Bookwisely once.",
      "Create the invoice with the customer and items.",
      "Check the tax lines and the invoice number.",
      "Download the PDF and send it to your customer.",
    ],
    faq: [
      { q: "What is the GST invoice format?", a: "A GST tax invoice shows the supplier and recipient details, a running invoice number and date, each item with its HSN or SAC code, the taxable value, the CGST and SGST or IGST amounts, the place of supply and the total." },
      { q: "What is the maximum length of a GST invoice number?", a: "It can be up to 16 characters, made of letters, numbers, a hyphen or a slash, and it must be unique for the financial year." },
      { q: "Can I get the GST invoice format in Excel or Word?", a: "Bookwisely creates the invoice as a PDF with all the fields filled in. It does not export Excel or Word files." },
      { q: "Is this tax or legal advice?", a: "No. Bookwisely is a tool. Check the current rules for your business with your CA." },
    ],
    links: [
      { to: "/guides/what-is-a-gst-invoice", label: "What is a GST invoice?" },
      { to: "/guides/gst-invoice-numbering-rules", label: "GST invoice numbering rules" },
      { to: "/guides/hsn-and-sac-codes", label: "HSN and SAC codes" },
      { to: "/gst-invoice-generator", label: "GST invoice generator" },
    ],
  },

  {
    slug: "gst-billing-software-for-small-business",
    path: "/gst-billing-software-for-small-business",
    metaTitle: "GST Billing Software for Small Business and Shops | Bookwisely",
    metaDescription: "GST billing software for retail shops, traders, wholesalers, freelancers and small businesses in India. Invoices, stock, UPI QR, WhatsApp sharing and GST figures. Free to start.",
    eyebrow: "Billing software for small business",
    h1: "GST billing software for small businesses, shops and traders",
    lead: "Bookwisely is invoice-based GST billing for people who bill customers every day: shops, traders, wholesalers, freelancers and small service businesses. It works on your phone or computer with nothing to install.",
    sections: [
      {
        title: "Who it suits",
        bullets: [
          "Retail shops and traders who issue GST invoices to customers",
          "Wholesalers and distributors with regular, repeat customers",
          "Freelancers, consultants and agencies who invoice clients each month",
          "Small service businesses with one to ten staff, using roles for each person",
        ],
      },
      {
        title: "What it does for a small business",
        bullets: [
          "GST tax invoices with CGST, SGST and IGST, plus quotations, challans, credit notes and returns",
          "Customers and a ledger for each, showing who owes what, with one-tap follow-ups for late payers",
          "Items with HSN or SAC codes, GST rates and stock levels",
          "A UPI QR code and bank details on every invoice, and sharing on WhatsApp",
          "GSTR-1 and GSTR-3B figures as a helper, and a read-only link for your CA (paid plans)",
          "Team members with roles: owner, admin, staff and viewer, and an activity log of who changed what",
        ],
      },
      {
        title: "What it is not",
        paragraphs: [
          "Bookwisely is invoice-based billing. It is not a counter POS with barcode scanning, and not a restaurant table-order or kitchen system. If you need those, a dedicated POS is a better fit. If you bill by invoice, Bookwisely keeps it simple.",
        ],
      },
      {
        title: "Price",
        paragraphs: ["There is a free plan with 10 invoices. Standard is {std} a month for 100 invoices a month and 2 team members. Premium is {prem} a month for unlimited invoices and 10 team members."],
      },
    ],
    steps: [
      "Sign in at bookwisely.in and try the demo account to see a sample business.",
      "Add your business details, customers and items.",
      "Create and share your first invoice.",
      "Upgrade when you need more invoices, team members or GST helpers.",
    ],
    faq: [
      { q: "Is Bookwisely good for a small shop?", a: "Yes, if you issue GST invoices to customers. It is invoice-based, so it is not a barcode counter system." },
      { q: "Can my staff use it?", a: "Yes. Standard allows 2 team members and Premium 10, each with a role such as staff or viewer." },
      { q: "Does it track stock?", a: "Yes. Items can carry stock levels alongside HSN or SAC codes and GST rates." },
      { q: "Does it work on a PC?", a: "Yes. It runs in any modern browser on Windows, Mac, phone or tablet, with no download." },
    ],
    links: [
      { to: "/free-gst-billing-software", label: "Free GST billing software" },
      { to: "/invoice-app-for-android-iphone", label: "Invoice app for Android and iPhone" },
      { to: "/billing", label: "Pricing" },
    ],
  },

  {
    slug: "invoice-app-for-android-iphone",
    path: "/invoice-app-for-android-iphone",
    metaTitle: "GST Invoice App for Android and iPhone | Bookwisely",
    metaDescription: "Create GST invoices on your Android phone or iPhone. Bookwisely runs in your browser, can be added to your home screen, and needs no download. Free to start.",
    eyebrow: "Invoice app for Android and iPhone",
    h1: "GST invoice app for Android and iPhone",
    lead: "Bookwisely works like an app on your phone without a download. Open it in your browser, add it to your home screen, and create GST invoices wherever you are.",
    sections: [
      {
        title: "How it works on a phone",
        paragraphs: [
          "Bookwisely is a web app, not a Play Store or App Store download. Open bookwisely.in in Chrome on Android or Safari on iPhone, sign in, and use the browser's option to add it to your home screen. It then opens from its own icon, like an app.",
        ],
      },
      {
        title: "Made for the phone in your hand",
        bullets: [
          "Paste a WhatsApp order and Smart fill drafts the invoice (Standard and Premium)",
          "Snap a photo of a bill or a handwritten list and turn it into an invoice",
          "Speak the invoice in English or Hindi (Premium)",
          "Share the invoice on WhatsApp with a UPI QR code so customers pay on the spot",
          "Record payments and chase late ones with a tap",
        ],
      },
      {
        title: "One account on every device",
        paragraphs: ["Your invoices, customers and items are in the cloud. Start on your phone, finish on your computer, and your team sees the same data according to their role."],
      },
    ],
    steps: [
      "Open bookwisely.in in Chrome (Android) or Safari (iPhone).",
      "Sign in with Google or an email and password.",
      "Use the browser menu to add Bookwisely to your home screen.",
      "Create your first invoice and share it on WhatsApp.",
    ],
    faq: [
      { q: "Is there a Bookwisely app on the Play Store or App Store?", a: "No. Bookwisely is a web app that you open in the browser and can add to your home screen." },
      { q: "Does it work on iPhone?", a: "Yes. Open it in Safari, sign in, and add it to your home screen." },
      { q: "Does it work offline?", a: "No. It needs an internet connection." },
      { q: "Is the phone version free?", a: "You can start free. The free plan includes 10 invoices in total." },
    ],
    links: [
      { to: "/whatsapp-gst-invoice", label: "Create a GST invoice from WhatsApp" },
      { to: "/voice-invoice-app", label: "Voice invoice app" },
      { to: "/gst-bill-maker-online", label: "GST bill maker online" },
    ],
  },

  {
    slug: "voice-invoice-app",
    path: "/voice-invoice-app",
    metaTitle: "Voice Invoice App: Create GST Invoices by Speaking | Bookwisely",
    metaDescription: "Speak the customer, items and prices and Bookwisely drafts your GST invoice, in English or Hindi. A voice invoice generator for Indian small businesses (Premium).",
    eyebrow: "Voice invoice app",
    h1: "Voice invoice app: create a GST invoice by speaking",
    lead: "Typing an invoice on a phone is slow. Say it instead. Bookwisely turns what you say, in English or Hindi, into a draft GST invoice that you check and save.",
    sections: [
      {
        title: "How voice invoicing works",
        bullets: [
          "Press the Speak button on a new invoice and allow the microphone",
          "Say the customer, the items, the quantities and the prices, for up to 60 seconds",
          "Bookwisely drafts the invoice, matching customers and items you already saved",
          "Check it, fix anything that is wrong, and save. You always review before it is saved",
          "Recordings are not stored",
        ],
      },
      {
        title: "English or Hindi",
        paragraphs: ["Speak in whichever you are comfortable with. This is useful at the counter, on a delivery, or on the move, when typing is awkward."],
      },
      {
        title: "Plan",
        paragraphs: ["Voice invoicing is on the Premium plan ({prem} a month), together with Ask your books, bank statement import, automatic reminders and a read-only accountant link. Smart fill from a message or photo is on Standard ({std} a month)."],
      },
    ],
    steps: [
      "Upgrade to Premium from the Plan & billing page.",
      "Open a new invoice and press Speak.",
      "Say the invoice and review the draft.",
      "Save and share it on WhatsApp.",
    ],
    faq: [
      { q: "Can I create an invoice by voice?", a: "Yes, on Premium. Speak in English or Hindi for up to 60 seconds and Bookwisely drafts the invoice for you to check." },
      { q: "Are my voice recordings stored?", a: "No. Recordings are not stored." },
      { q: "Do I have to check the invoice?", a: "Yes. You always review the draft before saving it." },
      { q: "What if I do not have Premium?", a: "You can still paste a WhatsApp message or add a photo of a bill with Smart fill on Standard, or type the invoice on any plan." },
    ],
    links: [
      { to: "/blog/create-gst-invoice-by-speaking-hindi-english", label: "Step-by-step: invoice by voice" },
      { to: "/whatsapp-gst-invoice", label: "Create a GST invoice from WhatsApp" },
      { to: "/billing", label: "Pricing" },
    ],
  },

  {
    slug: "bookwisely-login",
    path: "/bookwisely-login",
    metaTitle: "Bookwisely Login: Sign In to Your GST Billing Account",
    metaDescription: "Sign in to Bookwisely at bookwisely.in with Google or your email and password. Reset your password, or create a free account to start GST invoicing.",
    eyebrow: "Bookwisely login",
    h1: "Bookwisely login: sign in to your GST billing account",
    lead: "Sign in to your Bookwisely account at bookwisely.in to create GST invoices, track payments and manage customers. New here? Create a free account in a minute.",
    ctaLabel: "Sign in to Bookwisely",
    sections: [
      {
        title: "How to sign in",
        bullets: [
          "Press Sign in and choose Continue with Google, or enter your email and password",
          "Forgot your password? Use the forgot-password link in the sign-in box and we email you a link to choose a new one",
          "Staff and viewers sign in with the email and password their owner set for them",
        ],
      },
      {
        title: "New to Bookwisely?",
        paragraphs: ["Create a free account with Google or an email and password. The free plan includes 10 GST invoices, PDF download and WhatsApp sharing, and a demo account adds sample data so you can look around first."],
      },
      {
        title: "Is this the right Bookwisely?",
        paragraphs: ["This is the GST billing and invoicing app at bookwisely.in. It is not appointment-booking software. If your account is with a booking product that has a similar name, use that product's own sign-in page."],
      },
    ],
    steps: [
      "Press Sign in on this page.",
      "Choose Continue with Google, or enter your email and password.",
      "You land on your dashboard with your invoices, customers and reports.",
    ],
    faq: [
      { q: "Where do I log in to Bookwisely?", a: "Go to bookwisely.in and press Sign in. You can use Google or your email and password." },
      { q: "I forgot my Bookwisely password. What do I do?", a: "Use the reset link in the sign-in box. We email you a link to choose a new password." },
      { q: "Can my team members log in?", a: "Yes. The owner adds them in Settings and sets their role. They sign in with their own email and password." },
      { q: "Is Bookwisely free to join?", a: "Yes. There is a free plan with 10 invoices in total, and no card is needed." },
    ],
    links: [
      { to: "/bookwisely-invoice", label: "About Bookwisely invoice" },
      { to: "/billing", label: "Pricing" },
      { to: "/contact", label: "Contact support" },
    ],
  },
];

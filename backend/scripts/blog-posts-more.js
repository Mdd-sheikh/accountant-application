// Seven more step-by-step articles with real screenshots of Bookwisely (sample data only). Merged into POSTS by blog-posts.js.

const SITE = "https://bookwisely.in";
const img = (name, alt) => `![${alt}](${SITE}/blog-images/${name}.jpg)`;

// slugs of the first four articles
const A = "how-to-create-a-demo-account-in-bookwise";
const B = "how-to-create-a-gst-invoice-in-bookwise-step-by-step";
const C = "create-gst-invoice-from-whatsapp-message-smart-fill";
const D = "share-gst-invoice-collect-upi-payment-follow-up";
// slugs of the articles in this file
const E = "create-gst-invoice-by-speaking-hindi-english";
const F = "create-gst-invoice-from-photo-of-a-bill";
const G = "how-to-add-team-members-in-bookwise";
const H = "bookwise-team-roles-and-activity-log-explained";
const I = "how-to-give-your-accountant-access-to-your-books";
const J = "bookwise-premium-plan-features-and-price";
const K = "gst-invoicing-software-from-30-rupees-a-month";

export const MORE = [
  // ------------------------------------------------------------------------------------------------------------------
  {
    slug: E,
    title: "Create a GST Invoice by Speaking: Hindi and English Voice Billing",
    excerpt: "Say the customer, the items and the prices out loud and Bookwisely fills in your GST invoice. Here is how voice invoicing works, who gets it, and how to ask your books questions by voice too.",
    tags: ["voice", "smart fill", "premium"],
    coverImage: `${SITE}/blog-images/voice-1-landing.jpg`,
    seoTitle: "Create a GST Invoice by Voice in Hindi or English",
    seoDescription: "Speak a GST invoice in Hindi or English and let Bookwisely fill it in. Screenshots of the Speak button, what to say, Premium access and Ask by voice.",
    content: `Typing an invoice on a phone is slow. Talking is fast. That is the idea behind **voice invoicing** in Bookwisely: you say who the customer is, what you sold and for how much, and the invoice form fills itself in for you to check.

This guide shows exactly how it works, with screenshots, and what you need to use it. Screenshots use sample data.

## What voice invoicing does

You speak for up to **60 seconds**, in **English or Hindi**, and Bookwisely turns what you said into a draft invoice: the customer, the items with quantities and prices, the GST rate and the due date. It is the same Smart fill that reads WhatsApp messages and photos of bills, with your voice as the input.

${img("voice-1-landing", "The Bookwisely home page showing create GST invoices from a voice note")}
*Paste a message, snap a bill or just speak. Voice is one of three ways to start an invoice.*

## Who can use it

**Speaking an invoice is part of the Premium plan.** Pasting a message or adding a photo works on the Standard plan too. Our [pricing guide](/blog/${J}) lists everything each plan includes.

## Step 1: Open Smart fill

Go to **Invoices**, press **Create invoice**, then press **Smart fill** at the top of the form.

## Step 2: Press "Speak the invoice"

Scroll to the bottom of the Smart fill window. Under the photo option you will find **Speak the invoice**, with a note that says you can speak in English or Hindi for up to 60 seconds and that the recording is not stored.

${img("voice-2-speak-button", "The Smart fill window with the Speak the invoice button")}
*On Premium the button is ready to use. Your browser will ask for permission to use the microphone the first time.*

The first time you press it, your browser asks for **permission to use your microphone**. Allow it. A **Stop** button with a timer replaces the microphone button while Bookwisely listens.

## Step 3: Say it the way you would tell a colleague

Speak naturally and include the main facts. For example:

- "Bill to Mehta Stores, two blue widgets at five hundred, consulting five thousand, GST eighteen percent, due in fifteen days."
- Or in Hindi style: "Mehta Stores ko do blue widget paanch sau mein, consulting paanch hazaar, GST atharah percent."

A good spoken invoice includes:

1. **The customer's name**, as it is saved in your Parties list
2. **Each item**, with the quantity and the price
3. **The GST rate**
4. **The due date**, if you want one ("due in 15 days")

Press **Stop** when you are done, or wait and it stops at 60 seconds.

## Step 4: Fill the invoice and check it

Press **Fill the invoice**. The form is filled in and a message reminds you to **check every line before saving**.

${img("smartfill-3-filled", "A new invoice filled in from the spoken or typed order")}
*The customer, items, GST and due date are filled in. Check each line, then save.*

Never skip the check. Names and numbers heard in a noisy shop can be misread, and a wrong amount on an invoice is awkward to fix later. Fix anything in the form like a normal invoice, then **Save & send**. Our [step-by-step invoice guide](/blog/${B}) explains every field.

## Tips for better results

- **Speak slowly and clearly.** A steady pace beats a fast mumble.
- **Find a quiet spot.** Market noise and traffic make mistakes more likely.
- **Say numbers plainly**, for example "five thousand" rather than a long string of digits.
- **Say the customer's name the way it is saved.**
- **Keep it under a minute.** For a long order, speak it in two goes or paste the text instead.

## What happens on the Standard plan

If you are on Standard, the Speak button carries a small **Premium** label.

${img("voice-4-standard-locked", "The Smart fill window on the Standard plan, with a Premium label on Speak the invoice")}
*On Standard the Speak button shows a Premium label. Message and photo still work.*

Press it and Bookwisely shows what upgrading to Premium includes, so you can decide whether it is worth it.

${img("voice-5-upgrade-popup", "The upgrade popup explaining that speaking an invoice is on the Premium plan")}
*The upgrade window shows the Premium price and what it adds.*

## Ask your books by voice too

Premium also includes **Ask your books**. Press the **Ask** button at the top of any page and either type a question or tap the microphone and say it. Good questions to start with: who owes me the most, how much did I bill this month, what is overdue, what did I spend this month.

${img("voice-3-ask-books", "The Ask your books window with suggested questions and a microphone button")}
*Ask about your sales, who owes you, expenses or GST. Answers come from your own Bookwisely records.*

## Is my voice recording saved?

The note on the button says the recording is not stored. It is used to fill in the invoice and nothing more. For how we handle your data, see our [privacy policy](/privacy-policy).

## When voice is the best choice

- You are standing at the counter or on the road and your hands are busy.
- You would rather say "Hindi mein bol do" than type in English.
- You make many small invoices a day.

For orders that already arrive as text, [Smart fill from a WhatsApp message](/blog/${C}) is just as quick. For paper bills, try a [photo of the bill](/blog/${F}).

Ready to try it? [Open Bookwisely](/) and press Smart fill on a new invoice.
`,
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    slug: F,
    title: "Create a GST Invoice From a Photo of a Bill or Handwritten List",
    excerpt: "Got a handwritten order list or a paper bill? Add a photo or PDF and Bookwisely's Smart fill reads the customer, items and prices into an invoice for you to check. No retyping.",
    tags: ["smart fill", "photo", "guide"],
    coverImage: `${SITE}/blog-images/photo-1-attach-bill.jpg`,
    seoTitle: "Create a GST Invoice From a Photo of a Bill",
    seoDescription: "Turn a photo of a handwritten list or paper bill into a GST invoice with Bookwisely Smart fill. Screenshots, photo tips and what to check before saving.",
    content: `A lot of Indian business still starts on paper: a handwritten order list from a regular customer, a note passed over the counter, or a bill from a supplier. Turning that into a proper GST invoice means typing it all in again.

With **Smart fill**, you take a photo instead. Bookwisely reads it and fills in the invoice, and you check the result before anything is saved. The screenshots below use a made-up handwritten bill and sample data.

## What you can add

- A **photo** of a handwritten list or a printed bill (JPG, PNG or WebP)
- A **PDF** of a bill
- Up to **5 MB** per file

The file is read to fill in your invoice and is not stored. This works on the **Standard** and **Premium** plans. See [what each plan includes](/blog/${J}).

## Step 1: Take a clear photo

Good input makes a big difference:

1. Put the paper **flat** on a table.
2. Use **good light**, with no shadow across the writing.
3. Fill the frame with the page and keep the phone **straight above it**.
4. Make sure the **customer's name, items, quantities and prices** are all visible.

## Step 2: Open Smart fill

Go to **Invoices**, press **Create invoice**, then press **Smart fill** at the top of the form.

${img("smartfill-1-open", "The Smart fill window with options to paste a message or add a photo or PDF")}
*Smart fill takes pasted text, a photo or PDF, or your voice.*

## Step 3: Add the photo

Press **Add a photo or PDF** and choose the picture from your gallery or take a new one. The file name appears in a small box, with a cross if you want to remove it.

${img("photo-1-attach-bill", "The Smart fill window with a handwritten bill photo attached")}
*A sample photo attached. You can also add a typed note in the message box above it.*

You can add a short typed note in the message box as well, for example "bill to Mehta Stores, due in 15 days", if the photo does not show those details.

## Step 4: Fill the invoice

Press **Fill the invoice**. In a couple of seconds the invoice form is filled in, with a reminder to check every line before saving.

${img("photo-2-invoice-filled", "A new invoice filled in from the photo, with customer, GST and total in the summary")}
*The customer is matched from your Parties list and the items, GST and total are filled in.*

If the customer is already saved in your Parties list, Bookwisely picks that customer instead of making a duplicate.

## Step 5: Check it against the paper

Hold the original next to the screen and check:

- **The customer** is the right one.
- **Every quantity and price** matches the paper. Handwritten numbers such as 1 and 7, or 5 and 6, are the easiest to misread.
- **The GST rate** on each line is right for what you sell. A bill from a supplier may already include tax, so make sure you are not adding it twice.
- **The due date** is what you agreed.

Fix anything directly in the form, then save and send as usual. Our [invoice guide](/blog/${B}) covers every field.

## Common problems and fixes

- **Some lines are missing.** Take the photo again closer, or type those lines into the message box.
- **A name is slightly different.** Pick the correct customer from the list.
- **The price is wrong on one line.** Edit that line. Nothing is saved until you press Save.
- **A PDF will not upload.** Check it is under 5 MB.

## Photo, message or voice?

| If your order arrives as | Use |
|---|---|
| A handwritten list or paper bill | A photo, as in this guide |
| A WhatsApp or SMS text | [Paste the message](/blog/${C}) |
| Something you want to say out loud | [Speak the invoice](/blog/${E}) on Premium |

## Keep a record

Once the invoice is saved, you can [share it on WhatsApp with a UPI QR code](/blog/${D}) so your customer can pay straight away.

Want to practise without touching real data? Add sample data with the [Bookwisely demo account](/blog/${A}) first. Or [open Bookwisely](/) and try it with a real bill.
`,
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    slug: G,
    title: "How to Add Team Members in Bookwisely (Staff, Admin and Viewer)",
    excerpt: "Give your staff, manager or accountant their own login instead of sharing yours. A step-by-step guide to adding a team member, picking their role and keeping control of what they can do.",
    tags: ["team", "getting started", "guide"],
    coverImage: `${SITE}/blog-images/team-2-add-member.jpg`,
    seoTitle: "How to Add Team Members to Your Billing Software",
    seoDescription: "Add staff, admin or viewer logins in Bookwisely. Screenshots of the Team tab, role choices, setting a password and the team limit on each plan.",
    content: `Sharing one login with the whole team is risky. You cannot tell who changed what, and you cannot take away one person's access without changing the password for everyone.

Bookwisely lets you give each person **their own login with the right level of access**. This guide shows how to add a team member, step by step. Screenshots use sample data.

## What you need first

- The **Standard or Premium plan**. Team access is not on the Free plan.
- You must be the **owner** or an **admin** of the business.
- The person's **email address**, which becomes their login.

## How many team members can I add?

- **Free:** just you, no team members
- **Standard:** 2 team members
- **Premium:** 10 team members

If you reach your limit, Bookwisely tells you your plan's limit and offers an upgrade. See the [plan comparison](/blog/${J}) for the full list.

## Step 1: Open Settings and choose Team

Open **Settings** and choose **Team** from the menu on the left. You will see everyone who already has access, starting with you as the **owner**.

${img("team-1-team-tab", "The Team tab in Settings listing the owner, a staff member and a viewer")}
*The Team tab lists the owner and every member, with their role. The three roles are explained at the top.*

## Step 2: Press "Add member"

Press **Add member** at the top right. A short form opens.

${img("team-2-add-member", "The Add team member form with name, email, role and password fields")}
*Four fields: name, email, role and password.*

## Step 3: Fill in the details

- **Name:** how they will appear in the team list and in the activity log.
- **Email (their login):** they sign in with this email address. It cannot be changed later, so type it carefully.
- **Role:** choose **staff**, **viewer**, or, if you are the owner, **admin**. The line under the field explains what each role can do.
- **Password:** at least **10 characters**.

${img("team-3-member-details", "The Add team member form filled in with a name, email and the staff role")}
*A sample member being added as staff. The password box hides what you type.*

**Share the password privately**, for example in person or in a private message, not in a group chat. The form reminds you that your team member can change it under **Security** once they are signed in.

## Step 4: Save

Press **Save**. A message confirms "Team member added", and the person appears in the list straight away.

${img("team-4-member-added", "The Team tab with the new member added and a confirmation message")}
*The new member is in the list, ready to sign in.*

## Step 5: Tell them how to sign in

Your team member opens Bookwisely, chooses **Sign in**, and enters the **email and password** you set. They see only what their role allows. [How roles work](/blog/${H}) explains the differences in detail.

## Managing a member later

Each member has three buttons in the list:

- **Edit (pencil):** change their name or role, or set a new password
- **Switch access on or off (toggle):** pause someone's access without deleting them, for example while they are on leave
- **Remove (bin):** take them off the team for good

Admins can manage staff and viewers, but only the owner can change another admin.

## Good habits

1. **Give the lowest role that does the job.** A bookkeeper who only needs to look can be a viewer.
2. **One person, one login.** Never share a login, so the [activity log](/blog/${H}) tells you who did what.
3. **Switch off access the day someone leaves.**
4. **Use a strong, unique password** for each member.

## Next steps

- Learn what each role can and cannot do in [Bookwisely team roles and the activity log](/blog/${H}).
- Need your CA to see the books without a login? Use [accountant access](/blog/${I}) instead.
- New to Bookwisely? [Create your first invoice](/blog/${B}) or try the [demo account](/blog/${A}).

Ready to add your team? [Open Bookwisely](/) and go to Settings, then Team.
`,
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    slug: H,
    title: "How Teams Work in Bookwisely: Roles, Permissions and the Activity Log",
    excerpt: "Owner, admin, staff or viewer: what each role can do, who can see the team page, and how the activity log shows who created, changed or cancelled something.",
    tags: ["team", "activity log", "guide"],
    coverImage: `${SITE}/blog-images/team-5-activity-log.jpg`,
    seoTitle: "Team Roles and Activity Log in Billing Software",
    seoDescription: "Understand Bookwisely team roles (owner, admin, staff, viewer) and how the activity log records who created or changed invoices. Screenshots included.",
    content: `Once more than one person uses your billing software, two questions matter: **who is allowed to do what**, and **who did what**. Bookwisely answers both with **roles** and an **activity log**.

This guide explains how a team works day to day. If you have not added anyone yet, start with [how to add team members](/blog/${G}). Screenshots use sample data.

## The four roles

Every person on your business has one of four roles.

| Role | What they can do |
|---|---|
| **Owner** | Full control, including billing and the team |
| **Admin** | Everything except changing the owner. Can manage the team |
| **Staff** | Can create and edit records, but cannot delete anything |
| **Viewer** | Can look at everything but cannot change anything |

The owner is the person who created the account. There is one owner per business.

${img("team-1-team-tab", "The Team tab showing the role descriptions and the list of members")}
*The Team tab spells out the three roles you can give out. The owner role belongs to the account creator.*

## Which role should I give?

- **Staff** is right for the person who makes invoices and records payments every day. They can work freely but cannot delete anything, which protects your records from mistakes.
- **Viewer** suits someone who only needs to look: a business partner, an investor or a bookkeeper who checks the numbers.
- **Admin** is for a trusted manager who can also look after the team. Give it sparingly.
- **Owner** stays with you.

If you only want your **CA** to see the numbers, a read-only [accountant link](/blog/${I}) is usually simpler than a login.

## What the app hides for you

The server enforces these rules, and the app hides buttons that would be refused. For example, a viewer will not see buttons to create or edit, and only the owner and admins see the **Team** and **Activity** pages in Settings. The owner is the only one who sees the **Accountant** tab.

## The activity log

The **Activity** tab answers "who changed this?". It lists everything that was **created, changed or cancelled, and by whom**, newest first, and keeps it for **one year**.

${img("team-5-activity-log", "The Activity tab listing who created invoices, recorded payments and added customers")}
*Each line shows the person, their role (for team members), what they did and which record it was.*

Each entry shows:

- **Who** did it, with their role next to the name for team members
- **What** they did, such as creating an invoice, recording a payment, adding a customer or sharing an invoice
- **Which record** it was, for example the invoice number
- **When**, as "26 min ago", "2 h ago" or "3 d ago". Hover to see the exact time.

Press **Load more** at the bottom to go further back.

## Real situations the log helps with

- **"Who made this invoice for the wrong amount?"** Find the invoice number and see who created it.
- **"Did someone record that payment?"** Look for the payment entry and the person who made it.
- **"What did the new hire do on their first day?"** Scan their entries.
- **Before a dispute with a customer**, check exactly when an invoice was created and shared.

## Plans and limits

Team access and the activity log are available on **Standard** and **Premium**. Standard allows **2 team members** and Premium allows **10**. Compare the plans in our [pricing guide](/blog/${J}) or the [₹75 Standard plan overview](/blog/${K}).

## Taking access away

Open **Settings**, then **Team**:

1. Use the **toggle** next to a person to switch their access off. Their login stops working, but their name and past activity stay.
2. Use the **bin** to remove them completely.
3. Use the **pencil** to change their role, for example from staff to viewer.

Do this the day someone leaves.

${img("team-4-member-added", "The Team tab with edit, access toggle and remove buttons beside each member")}
*Each member has buttons to edit, switch access on or off, and remove.*

## A simple setup for a small business

1. **You** as owner.
2. **One staff login** for whoever makes invoices.
3. **A viewer or an accountant link** for your CA or partner.
4. Check the **Activity** tab once a week.

That is secure, simple and fits comfortably inside the Standard plan's two team members.

Ready to set it up? [Open Bookwisely](/) and go to Settings, then Team.
`,
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    slug: I,
    title: "How to Give Your Accountant Access to Your Books (Read-Only Link)",
    excerpt: "Stop emailing Excel files to your CA every month. Create one read-only link, send it on WhatsApp or email, and your accountant sees sales, purchases, expenses and GST by month, with CSV downloads.",
    tags: ["accountant", "gst", "premium"],
    coverImage: `${SITE}/blog-images/accountant-3-ca-view.jpg`,
    seoTitle: "Give Your CA Read-Only Access to Your GST Books",
    seoDescription: "Create a safe read-only link for your accountant in Bookwisely: sales, purchases, expenses and GST by month with CSV download. Step by step with screenshots.",
    content: `Every month the same ritual: export reports, attach files, email your CA, answer questions, and send updated files when something changes. It wastes time, and the files are out of date as soon as you send them.

Bookwisely has a simpler way: **one read-only link** for your accountant. They open it whenever they need the latest figures, and they cannot change anything. Screenshots use sample data.

## What your accountant sees

When your accountant opens the link, they get a clean page with five views:

- **GST by month**: taxable sales, output GST, credit notes, input GST from purchases and expenses, and net GST for each month
- **Sales**: every invoice with customer, taxable value, GST and total
- **Credit notes**
- **Purchases**
- **Expenses**

They can **download a CSV** of whichever view they are on, and filter by month. The page covers the **last 18 months** and shows the date it was generated.

${img("accountant-3-ca-view", "The accountant's read-only page showing GST by month with a Download CSV button")}
*The read-only view your accountant sees. A lock icon at the top reminds them it is read-only, with the date the link expires.*

## What they cannot do

- They **cannot change** anything.
- They **cannot log in**. There is no account, only the link.
- They only see the figures listed above.

## Who can create the link

Accountant access is part of the **Premium plan**, and only the **owner** of the business sees the Accountant tab. See the [full plan comparison](/blog/${J}).

## Step 1: Open Settings and choose Accountant

Open **Settings** and choose **Accountant** on the left. If no link exists yet, the page says **No active link** and that your accountant cannot see anything right now.

${img("accountant-1-settings", "The Accountant tab in Settings with no active link and a Create link button")}
*Pick how long the link should work: 7, 30 or 90 days. Then press Create link.*

## Step 2: Choose how long the link lasts

Use the dropdown to pick **7 days**, **30 days** or **90 days**. A shorter time is safer. For a monthly review, 7 or 30 days is usually enough.

## Step 3: Press "Create link"

Bookwisely creates the link and shows it once.

${img("accountant-2-link-ready", "The accountant link ready with Copy, Send on WhatsApp and Email it buttons")}
*Copy it now. For safety it cannot be shown again after you leave the page.*

Important: **copy it straight away.** It is shown once and cannot be displayed again. If you lose it, simply create a new one.

## Step 4: Send it to your CA

Use the buttons under the link:

- **Copy** to paste it anywhere
- **Send on WhatsApp**, which opens WhatsApp with a ready message
- **Email it**, which opens your email app with a ready message

## Keeping it safe

Anyone who has the link can see your figures until it expires or you turn it off, so:

1. **Send it only to people you trust**, and not in group chats.
2. **Pick the shortest time that works.**
3. **Turn it off when your CA is done.** The Accountant tab shows "Link is active" with the expiry date and a **Turn off** button.
4. **Creating a new link replaces the old one**, so the earlier link stops working.

## Accountant link or team login?

| You want your CA to | Use |
|---|---|
| Look at the numbers and download reports | A read-only **accountant link** (this guide) |
| Work inside Bookwisely with their own login | [Add them as a team member](/blog/${G}) with a role such as viewer |

For most small businesses, the link is all a CA needs for GST filing and checking.

## A simple monthly routine

1. After month end, make sure all invoices and purchases are recorded.
2. Create a 7-day link and send it on WhatsApp.
3. Your CA opens **GST by month** and checks the figures.
4. They download the CSVs they need.
5. The link expires, or you turn it off.

If you want help getting your own GST numbers right, our guides on [CGST, SGST and IGST](/guides/cgst-sgst-igst-explained) and [HSN and SAC codes](/guides/hsn-and-sac-codes) are a good start. Input GST in the accountant view assumes every purchase and expense GST amount is eligible, so your CA should confirm eligibility before claiming.

Ready to simplify month end? [Open Bookwisely](/) and create your accountant link.
`,
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    slug: J,
<<<<<<< HEAD
    title: "Bookwise Premium at ₹150 a Month: Everything You Get",
    excerpt: "Premium costs ₹150 a month (₹1,500 a year) and adds unlimited invoices, voice invoicing, Ask your books, accountant access, automatic reminders and more. Here is what it includes and who it is for.",
    tags: ["pricing", "premium", "features"],
    coverImage: `${SITE}/blog-images/price-1-monthly.jpg`,
    seoTitle: "Bookwise Premium at ₹150/Month: Features and Price",
    seoDescription: "Bookwise Premium is ₹150 a month or ₹1,500 a year: unlimited GST invoices, voice billing, Ask your books, accountant access, reminders and 10 team members.",
    content: `Premium is Bookwise's most complete plan. It costs **₹150 a month**, or **₹1,500 a year** if you pay yearly. That is about **₹5 a day**, and for that you get everything in Standard plus the tools that save the most time.
=======
    title: "Bookwisely Premium at ₹75 a Month: Everything You Get",
    excerpt: "Premium costs ₹75 a month (₹800 a year) and adds unlimited invoices, voice invoicing, Ask your books, accountant access, automatic reminders and more. Here is what it includes and who it is for.",
    tags: ["pricing", "premium", "features"],
    coverImage: `${SITE}/blog-images/price-1-monthly.jpg`,
    seoTitle: "Bookwisely Premium at ₹75/Month: Features and Price",
    seoDescription: "Bookwisely Premium is ₹75 a month or ₹800 a year: unlimited GST invoices, voice billing, Ask your books, accountant access, reminders and 10 team members.",
    content: `Premium is Bookwisely's most complete plan. It costs **₹75 a month**, or **₹800 a year** if you pay yearly. That is about **₹2.50 a day**, and for that you get everything in Standard plus the tools that save the most time.
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6

> Prices and features can change. The figures here match the Bookwisely pricing page when this was written. Always check the [current pricing](/#pricing) before you buy.

## Premium at a glance

${img("price-1-monthly", "The Bookwisely pricing section showing the Free, Standard and Premium plans")}
*The pricing section on the Bookwisely home page. Premium is marked "Most complete".*

| | Free | Standard | Premium |
|---|---|---|---|
| Price per month | Free | ₹75 | ₹150 |
| Price per year | Free | ₹750 | ₹1,500 |
| Invoices | 10 in total | 100 every month | Unlimited |
| Team members | Just you | 2 | 10 |

## What Premium adds on top of Standard

### 1. Unlimited invoices

No monthly cap. If you issue hundreds of invoices a month, you never get stopped at a limit.

### 2. Create invoices by speaking

Say the customer, items and prices in English or Hindi and the invoice fills in. See [how voice invoicing works](/blog/${E}).

### 3. Ask your books

Type or say a question like "who owes me the most?" or "what did I spend this month?" and get an answer from your own records.

${img("voice-3-ask-books", "The Ask your books window with suggested questions")}
*Ask your books answers from your own Bookwisely records.*

### 4. Accountant access

One read-only link for your CA, with GST by month, sales, purchases and expenses and CSV downloads. See [how to give your accountant access](/blog/${I}).

${img("accountant-3-ca-view", "The read-only accountant view showing GST by month")}
*What your accountant sees from the link.*

### 5. Automatic payment reminders

Choose when polite reminders go out: days before the due date, on the due date and after it, with a gap between repeats and a maximum number. Late payers get nudged without you lifting a finger.

### 6. Daily summary

A short summary of your business on WhatsApp or email.

### 7. Bank statement import and bill scanning

Import a bank statement and match entries automatically, or scan a bill into expenses.

### 8. Up to 10 team members

Give your staff and managers their own logins with roles. Read [how teams work](/blog/${H}).

## Everything from Standard is included too

Premium includes recurring invoices, Smart fill from a message or photo, the GST filing helper (GSTR-1 and GSTR-3B figures), insights with a cash-flow forecast and late-payer scores, the activity log, and invoice design with your brand colour.

## Monthly or yearly?

- **Monthly: ₹150.** Flexible, and you can stop any time.
- **Yearly: ₹1,500.** That works out to about ₹125 a month and saves **₹300 a year**, which is two months free.

Choose yearly if you are sure you will use it for the full year.

## Who should pick Premium

Choose Premium if you:

- Issue **many invoices** and do not want a monthly limit
- Create invoices **on the move** and prefer talking to typing
- Work with a **CA** who needs regular access to your numbers
- Chase **late payments** every week
- Have **several people** helping with billing

## Who is fine with Standard

If you issue fewer than 100 invoices a month, mostly type or paste your orders, and do not need Ask, voice or accountant access, Standard at ₹75 may be all you need. Read the [Standard plan overview](/blog/${K}).

## How to upgrade

Open **Settings**, then **Subscription**, or tap any **Premium** label in the app. You can start on Free, try everything with the [demo account](/blog/${A}), and upgrade when you are ready.

Ready? [See the pricing](/#pricing) or [open Bookwisely](/) and start free.
`,
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    slug: K,
<<<<<<< HEAD
    title: "GST Invoicing Software From ₹75 a Month: What Standard Includes",
    excerpt: "Bookwise Standard starts at ₹75 a month for businesses anywhere in India. See what you get for about ₹2.50 a day: 100 invoices a month, Smart fill, GST filing help, insights and team access.",
    tags: ["pricing", "standard", "features"],
    coverImage: `${SITE}/blog-images/price-2-yearly.jpg`,
    seoTitle: "GST Billing Software From ₹75/Month Across India",
    seoDescription: "Bookwise Standard costs ₹75 a month: 100 GST invoices, invoices from a message or photo, GST filing helper, insights, team access and invoice design.",
    content: `Billing software does not have to cost a lot. **Bookwise Standard starts at ₹75 a month**, which is about **₹2.50 a day**, for businesses anywhere in India, from a corner shop in a small town to a freelancer in a big city.
=======
    title: "GST Invoicing Software From ₹30 a Month: What Standard Includes",
    excerpt: "Bookwisely Standard starts at ₹30 a month for businesses anywhere in India. See what you get for about ₹1 a day: 100 invoices a month, Smart fill, GST filing help, insights and team access.",
    tags: ["pricing", "standard", "features"],
    coverImage: `${SITE}/blog-images/price-2-yearly.jpg`,
    seoTitle: "GST Billing Software From ₹30/Month Across India",
    seoDescription: "Bookwisely Standard costs ₹30 a month: 100 GST invoices, invoices from a message or photo, GST filing helper, insights, team access and invoice design.",
    content: `Billing software does not have to cost a lot. **Bookwisely Standard starts at ₹30 a month**, which is about **₹1 a day**, for businesses anywhere in India, from a corner shop in a small town to a freelancer in a big city.
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6

This guide explains what you get for that price, who it suits, and how it compares with the Free and Premium plans.

> Prices and features can change. These figures match the Bookwisely pricing page when this was written. Check the [current pricing](/#pricing) before you buy.

## The price

<<<<<<< HEAD
${img("price-1-monthly", "The Bookwise pricing section showing the Standard plan monthly price")}
*Standard is ₹75 a month. Free and Premium are shown beside it.*
=======
${img("price-1-monthly", "The Bookwisely pricing section with Standard at 30 rupees a month")}
*Standard is ₹30 a month. Free and Premium are shown beside it.*
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6

- **Monthly: ₹75**
- **Yearly: ₹750**, which is two months free (about ₹62 a month), paid once a year

Our pricing page says there are no hidden fees and no lock-in.

${img("price-2-yearly", "The pricing section switched to yearly showing the Standard yearly price")}
*Switch to Yearly to see the annual price. Standard saves ₹150 a year and Premium saves ₹300 a year.*

## What Standard includes

- **100 invoices every month**
- **2 team members with roles.** See [how to add team members](/blog/${G}).
- **Recurring invoices** for regular customers
- **Invoice from a message or photo (AI).** Paste a WhatsApp order or add a photo of a bill and Bookwisely fills in the invoice. See [Smart fill with messages](/blog/${C}) and [Smart fill with photos](/blog/${F}).
- **GST filing helper** with GSTR-1 and GSTR-3B figures
- **Insights**: cash-flow forecast and late-payer scores
- **Activity log**: who changed what. See [roles and the activity log](/blog/${H}).
- **Invoice design** and your brand colour
- **Everything in Free**

${img("photo-2-invoice-filled", "An invoice filled in automatically from a photo, available on the Standard plan")}
*An invoice filled in from a photo of a bill. This works on Standard.*

## What you get on every plan, including Free

- GST invoices, quotations, challans, credit notes and returns
- PDF, WhatsApp and email sharing
- Customers, items and stock
- One-tap follow-ups, repeat last invoice and demo mode

You can [share an invoice with a UPI QR code](/blog/${D}) on any plan.

## What Standard does not include

To keep Standard simple and cheap, a few tools are on **Premium** (₹150 a month): creating invoices by voice, Ask your books, the daily summary, bank statement import, bill scanning, automatic reminders and the accountant link. Unlimited invoices and 10 team members are Premium too. See [everything Premium includes](/blog/${J}).

## Is it worth ₹75?

Do a quick sum. If Smart fill saves you even five minutes on a single invoice, or the late-payer scores help you chase one overdue payment, the plan has paid for itself that month. The ₹75 cost works out to about ₹2.50 a day, less than a cup of tea.

## Who Standard suits

- **Small shops and traders** making up to a few invoices a day
- **Freelancers and consultants** billing clients monthly
- **Small service businesses** with one or two helpers
- **Anyone moving from Excel** who wants GST handled properly

## When to move up to Premium

Consider Premium when you pass about 100 invoices a month, want to create invoices by voice, or have a CA who needs regular access.

## How to get started

1. [Open Bookwisely](/) and sign in with Google. It is free to start.
2. Try it with the [demo account](/blog/${A}).
3. Make your [first real invoice](/blog/${B}).
4. When you want Standard, open **Settings**, then **Subscription**.

Start free today and upgrade only when it makes sense. [Open Bookwisely](/) to begin.
`,
  },
];

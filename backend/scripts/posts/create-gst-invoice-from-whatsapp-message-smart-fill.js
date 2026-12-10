// One blog article. Publish it with:  node scripts/publish-post.js scripts/posts/create-gst-invoice-from-whatsapp-message-smart-fill.js
// (add --dry first to check it without touching the database). Images come from Cloudinary.
import { img, url } from "../blog-images.js";

export default {
  slug: "create-gst-invoice-from-whatsapp-message-smart-fill",
  title: "Create a GST Invoice from a WhatsApp Message in Seconds with Smart Fill",
  excerpt: "Paste a customer's WhatsApp order, or add a photo of a handwritten list, and Bookwisely Smart Fill fills in the customer, items and GST for you. See how it works, step by step, and what to check before you save.",
  tags: ["smart fill", "invoicing", "how to"],
  coverImage: url("smartfill-3-filled"),
  seoTitle: "Create a GST Invoice from a WhatsApp Message | Smart Fill",
  seoDescription: "Paste a WhatsApp order or add a photo of a bill and Smart Fill fills the customer, items and GST on your invoice. A step-by-step guide.",
  authorName: "Bookwisely Team",
  content: `Most small business orders do not arrive in a form. They arrive on WhatsApp: "Send 2 blue widgets and the consulting work to Sharma Traders, GST 18%." Then someone has to type all of it again into an invoice.

**Smart Fill** removes that second step. You paste the message, Bookwisely reads it, and the invoice fills itself in. You check it and save.

## Where to find Smart Fill

Open **Sales > Invoices** and click **New Invoice**. At the top right of the screen, next to **Cancel**, you will see the **Smart fill** button. Click it.

${img("smartfill-1-open", "The Smart fill window on the New Invoice screen, with a box for a message or order and an Add a photo or PDF button")}

The window asks for one of two things:

- **A message or an order.** Paste text you copied from WhatsApp, SMS or email.
- **A photo or PDF.** Add a picture of a handwritten list or a bill. JPG, PNG, WebP or PDF files up to 5 MB work, and the file is read and not stored.

## Paste the message

Paste your text into the **Message or order** box. It does not need to be neat. A message like this works well:

- Bill to Sharma Traders
- 2 x Blue Widget @ 500
- Consulting - 5000
- GST 18%, due in 15 days

If you want to try it first, click **Use an example** under the box and Bookwisely fills in a sample message for you.

${img("smartfill-2-message", "The Smart fill window with a sample order typed in and the Fill the invoice button now active")}

When there is text in the box, the **Fill the invoice** button turns active. Click it.

## Check what it filled in

In a moment the invoice is filled in, and a green message tells you: *"Filled in from your message, please check every line before saving."*

${img("smartfill-3-filled", "The New Invoice screen after Smart fill, with the customer chosen, items added and the CGST, SGST and total calculated")}

On the screen you can see:

- **The customer.** Smart Fill picks the matching customer from your Parties list and shows their address and GSTIN.
- **The items and GST.** The lines are added and the **Summary** works out the taxable value, CGST, SGST and the final total.
- **The dates.** The invoice date is today, and a due date such as "in 15 days" is set from your message.

Smart Fill saves you the typing, not the checking. Look at each line before you save: the customer, the quantities, the rates and the GST rate. If something is off, change it like any other invoice field.

## Tips for better results

- **Name the customer the way it appears in your Parties list.** It is easier to match "Mehta Stores" than "Mehta ji".
- **Write the quantity and the rate for each item.** "2 x Blue Widget @ 500" is clearer than "2 widgets".
- **Say the GST rate once.** For example "GST 18%".
- **Add the due date in plain words,** such as "due in 15 days".
- **Take photos in good light.** For a handwritten list, keep the page flat and the writing in focus.

## Who should use it

Smart Fill helps most if you take orders on WhatsApp or over the phone and write them down, if you bill the same few customers often, or if a team member does the data entry and you want fewer typing mistakes.

## Try it now

Open a new invoice, click **Smart fill**, press **Use an example** and see the invoice fill in. If you do not have an account yet, you can start with a demo business and try it without entering your own data.

Faster invoices mean faster payments. Paste the message, check it and send it.`,
};

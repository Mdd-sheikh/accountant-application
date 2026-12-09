// One blog article. Publish it with:  node scripts/publish-post.js scripts/posts/bookwisely-activity-log-who-changed-what.js
// (add --dry first to check it without touching the database)

const SITE = "https://bookwisely.in";
const img = (name, alt) => `![${alt}](${SITE}/blog-images/${name}.jpg)`;

export default {
  slug: "bookwisely-activity-log-who-changed-what",
  title: "Bookwisely Activity Log: See Who Created, Changed or Deleted What in Your Books",
  excerpt: "When more than one person works in your books, someone will ask: who changed this? The Activity log answers it in one list. Here is where to find it, how to read each line, and five times it saves you a long search.",
  tags: ["activity log", "team", "how to"],
  coverImage: `${SITE}/blog-images/activity-1-log.jpg`,
  seoTitle: "Bookwisely Activity Log: See Who Changed What in Your Books",
  seoDescription: "Find out who created an invoice, edited an item or deleted a customer. Learn where the Activity log is, how to read it and when it helps. Kept for one year.",
  authorName: "Bookwisely Team",
  content: `A customer says the amount on their invoice looks different from last week. An item's price has changed and nobody remembers touching it. A customer has vanished from your list. When you work alone these puzzles are rare. The moment a second person gets a login, they are not.

The **Activity log** in Bookwisely is a running list of what was created, changed or cancelled in your books, and by whom. This guide shows where it is and how to use it.

> The Activity log is part of the **Standard** and **Premium** plans, and it is shown to the account owner and to admins. See [what each plan includes](/blog/bookwise-premium-plan-features-and-price).

## Where to find it

1. Open **Settings** from the left menu.
2. Choose the **Activity** tab in the list on the left.

If you see an upgrade message instead of a list, your plan does not include the Activity log yet. If there is no Activity tab at all, you are signed in as a staff member or a viewer, who do not see it.

## Read one line of the log

Each line is a short sentence, so you can read the list like a story.

${img("activity-1-log", "The Activity tab listing entries such as test created invoice INV/2026/0019, test updated the company profile and test edited an item")}

- **The circle** shows the first letter of the person's name.
- **The name** says who did it. If the person is a team member and not the owner, their role (such as *admin* or *staff*) appears next to the name.
- **The sentence** says what happened, in plain words: *created invoice*, *updated the company profile*, *edited an item*, *added an item* or *deleted a customer*.
- **The bold text** at the end names the thing that was changed, for example the invoice number *INV/2026/0019* or the item name *White tshirt*.
- **The time** under each line says how long ago it happened, such as *20 h ago* or *5 d ago*. Older entries show the date instead. Hover over the time to see the exact date and hour.

The page itself explains what it holds: everything that was created, changed or cancelled, and by whom, **kept for one year**.

## Go back through older entries

The newest actions are at the top. Scroll down to read what happened days or weeks ago, and press **Load more** at the bottom of the list when you want to go further back.

${img("activity-2-scrolling", "The Activity list scrolled down to show earlier entries about items, an invoice and a deleted customer")}

## Five times the Activity log saves you time

1. **A customer questions an invoice.** Find the invoice number in the log and see who created or edited it, and when.
2. **An item looks wrong.** Look for *edited an item* with the item's name to see who changed it and when.
3. **A customer is missing.** The log shows *deleted a customer* with the person who did it, so you can ask them directly.
4. **Before you file GST.** A quick look at the past month shows every invoice that was created, so you can compare it with your own records. The [monthly reconciliation checklist](/blog/gst-invoice-reconciliation-monthly-checklist-small-business) is a good companion.
5. **A new staff member's first week.** Read what they created and edited, and coach them on anything that looks off.

## Pair it with roles

The log tells you what happened. **Roles** limit what can happen in the first place. A *staff* member can create and edit records but not delete anything, and a *viewer* can look at everything but change nothing. Read [team roles and the activity log explained](/blog/bookwise-team-roles-and-activity-log-explained) to choose the right role for each person, and [how to add team members](/blog/how-to-add-team-members-in-bookwise) to set them up.

## Frequently asked questions

**Who can see the Activity log?**
The account owner and admins. Staff and viewers do not see the Activity tab.

**Does it record my own actions too?**
Yes. Every person who works in the account, including the owner, appears in the list.

**How long are entries kept?**
For one year.

**Is it on the Free plan?**
No. The Activity log comes with Standard and Premium.

**Can I use it to see what my accountant did?**
An accountant who uses the read-only link cannot change anything, so there is nothing to record. See [how to give your accountant access](/blog/how-to-give-your-accountant-access-to-your-books).

## Try it

Open **Settings**, choose **Activity** and scroll through the last week. You will probably recognise most lines, and the one you do not recognise is exactly why the log is there.
`,
};

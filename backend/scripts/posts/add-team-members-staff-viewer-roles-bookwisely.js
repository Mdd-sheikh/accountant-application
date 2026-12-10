// One blog article. Publish it with:  node scripts/publish-post.js scripts/posts/add-team-members-staff-viewer-roles-bookwisely.js
// (add --dry first to check it without touching the database). Images come from Cloudinary.
import { img, url } from "../blog-images.js";

export default {
  slug: "add-team-members-staff-viewer-roles-bookwisely",
  title: "How to Add Team Members in Bookwisely: Admin, Staff and Viewer Roles",
  excerpt: "Give your accountant, staff and family their own login without sharing your password. Learn what Admin, Staff and Viewer can do, and how to add, edit or remove a team member in Bookwisely.",
  tags: ["team", "access", "how to"],
  coverImage: url("team-1-team-tab"),
  seoTitle: "Add Team Members in Bookwisely | Admin, Staff, Viewer",
  seoDescription: "Give staff and your accountant their own login. See what Admin, Staff and Viewer roles can do and how to add a team member, step by step.",
  authorName: "Bookwisely Team",
  content: `The moment someone else helps with your books, a question comes up: how do you give them access without handing over your own password?

In Bookwisely you do not have to. Every person gets **their own login**, and you decide what they are allowed to do. This guide shows how to set it up.

## Why not share one login?

Sharing a password looks easy, but it causes problems:

- You cannot tell who created or changed an invoice.
- Anyone with the password can do everything, including delete records.
- When a person leaves, you have to change the password for everyone.

With separate logins, each person's work is their own, and you can switch off one person without affecting anyone else.

## Open the Team tab

Go to **Settings** and choose **Team** from the list on the left. This page shows everyone who has access to this business's books, and the **Add member** button is at the top right.

${img("team-1-team-tab", "The Team tab in Settings listing the owner, a staff member and a viewer, with an Add member button")}

Each person appears with their name, email and a role label, so you can see at a glance who can do what.

## Understand the three roles

Bookwisely gives you three roles to choose from:

- **Admin.** Can do everything except change the owner, and can manage the team.
- **Staff.** Can create and edit records, but cannot delete anything.
- **Viewer.** Can look at everything but cannot change anything.

A simple way to choose: give **Admin** to a partner or manager you fully trust, **Staff** to the person who makes invoices and enters expenses, and **Viewer** to someone who only needs to read, such as a family member or an advisor.

## Add a team member

1. Click **Add member**.
2. Type their **Name**.
3. Enter their **Email**. This is what they will use to log in.
4. Pick a **Role**. A short line under the field explains what the chosen role can do.
5. Set a **Password** of at least 10 characters.
6. Click **Save**.

${img("team-2-add-member", "The Add team member window with empty Name, Email, Role and Password fields")}

${img("team-3-member-details", "The Add team member window filled in with a name, an email address and the staff role")}

Share the password with the person privately, for example in a call or a personal message. They can change it themselves later under **Security**.

## Check that they were added

A green message says **Team member added**, and the new person appears in the list with their role.

${img("team-4-member-added", "The Team list after saving, showing the new staff member and a Team member added message")}

From the same list you can use the pencil icon to edit a person's details or role, and the bin icon to remove them when they no longer need access.

## See what your team did

Adding people is safer when you can see their work. Open the **Activity** tab in Settings and you will see who created, changed or deleted what, and when.

${img("team-5-activity-log", "The Activity log in Settings listing actions by team members with the date and time")}

If you want to know more about this, read our guide to the activity log.

## A few good habits

- **Give the lowest role that works.** Start with Viewer or Staff and raise it only if needed.
- **Use each person's own email.** Avoid shared addresses so the activity log stays clear.
- **Remove access on the day someone leaves.** It takes a few seconds.
- **For your CA, consider the Accountant tab.** It gives your chartered accountant a separate way to view your books.

Your plan decides how many team members you can add. You can check your seats on the **Plan & billing** page.

## Get started

Open **Settings > Team**, click **Add member** and give your first person their own login today.`,
};

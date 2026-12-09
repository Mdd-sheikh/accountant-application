// One blog article. Publish it with:  node scripts/publish-post.js scripts/posts/keep-your-books-secure-bookwisely-password-auto-sign-out.js
// (add --dry first to check it without touching the database)

const SITE = "https://bookwisely.in";
const img = (name, alt) => `![${alt}](${SITE}/blog-images/${name}.jpg)`;

export default {
  slug: "keep-your-books-secure-bookwisely-password-auto-sign-out",
  title: "Keep Your Books Secure in Bookwisely: Password, Auto Sign-Out and Signing Out Other Devices",
  excerpt: "Your books hold customer names, prices and payment details. Three settings in Bookwisely keep them private if a device is shared, left open or lost: a strong password, automatic sign-out and one tap to sign out every other device.",
  tags: ["security", "password", "how to"],
  coverImage: `${SITE}/blog-images/security-1-password.jpg`,
  seoTitle: "Bookwisely Security: Password, Auto Sign-Out, Other Devices",
  seoDescription: "Change your password, sign out automatically when you are away and sign out every other device. A short guide to the Security tab in Bookwisely.",
  authorName: "Bookwisely Team",
  content: `Your books hold your customers, your prices and your payment records. Most of the time that is fine, because only you open the account. But shop computers get shared, phones get lost and a cyber café browser stays signed in long after you leave.

The **Security** tab in Bookwisely has three simple tools for these moments. Each takes less than a minute to set up. This guide shows all three.

## Open the Security tab

1. Open **Settings** from the left menu.
2. Choose **Security** in the list on the left.

The Security tab is available to everyone who has a login, whether you are the owner, an admin, a staff member or a viewer. It has two cards: **Change password**, and **Sessions and privacy**.

## 1. Change your password

${img("security-1-password", "The Change password card with fields for current password, new password and confirm new password")}

1. Type your **current password**.
2. Type a **new password**. It must be **at least 10 characters**. A bar under the box shows how strong it is. It gets stronger when you mix upper and lower case letters, add a number and add a symbol.
3. Type the new password again under **Confirm new password**.
4. Tick **Show passwords** if you want to check what you typed, then press **Update password**.

The button stays pale until you have filled in the first two boxes.

**What happens next:** changing your password also **signs out all your other devices**. This device stays signed in, so you carry on working. If you were worried that someone else had your old password, that is exactly what you want.

Tips for a good password:

- Do not reuse the password from your email or your bank.
- A short sentence of unrelated words is easy to remember and hard to guess.
- Never share your own login with staff. Give each person their own, with the right role, as described in [how to add team members](/blog/how-to-add-team-members-in-bookwise).

## 2. Sign out automatically when you are away

The second card, **Sessions and privacy**, begins with a drop-down called **Sign out automatically when I am away**.

${img("security-2-sessions", "The Sessions and privacy card with the automatic sign-out drop-down and the Sign out other devices button")}

Choose how long Bookwisely waits before it signs you out of an idle device:

- Never (stay signed in)
- After 15 minutes
- After 30 minutes
- After 1 hour
- After 4 hours

Two things make this setting easy to live with:

- **It applies to this device only.** You can keep your own phone signed in and set a short time on the shop counter computer.
- **You get a 60-second warning first,** so nothing is lost by accident if you are simply reading something.

Which time should you pick? A computer that customers or staff can reach, such as a counter PC, deserves **15 or 30 minutes**. A phone only you use can stay on a longer time.

## 3. Sign out other devices

Still on the same card, **Sign out other devices** signs you out on every other phone, computer and browser at once. You stay signed in on the device you are using.

1. Press **Sign out other devices**.
2. Press **Yes, sign them out** to confirm. You can press **Cancel** if you pressed the first button by mistake.

Use it when:

- a phone or laptop with your books on it is lost or stolen,
- you signed in on a borrowed computer and forgot to sign out,
- a staff member who had your password has left.

For a staff member who had **their own login**, do not hand out your password at all. Remove them from the team instead, and see [team roles and the activity log](/blog/bookwise-team-roles-and-activity-log-explained) to decide what each person should be able to do.

## Other ways to keep your books safe

- **Give each person the smallest role that does the job.** A *viewer* can look but not change, and a *staff* member can create and edit but not delete.
- **Check the Activity log now and then.** It lists who created, changed or deleted things. Read [how the Activity log works](/blog/bookwisely-activity-log-who-changed-what).
- **Give your accountant the read-only link,** and keep your password to yourself. See [how to give your accountant access](/blog/how-to-give-your-accountant-access-to-your-books).
- **Pay for your plan inside the app.** Plan payments go through Razorpay, and the Plan & billing page states that your card details never touch Bookwisely's servers. See [how to use Plan & billing](/blog/how-to-use-plan-and-billing-in-bookwisely).

## A two-minute security routine

1. Set a **strong password** you do not use anywhere else.
2. Set **automatic sign-out** on every shared computer.
3. Press **Sign out other devices** whenever a phone is lost or a device was borrowed.
4. Give staff **their own logins** with the right role.

## Frequently asked questions

**I forgot my password. What do I do?**
Use **Forgot password?** on the sign-in screen. Bookwisely emails you a link to set a new one.

**Will automatic sign-out make me lose my work?**
No. You see a 60-second warning before you are signed out, and you can keep working if you are still there.

**Does the automatic sign-out setting apply to all my devices?**
No. It applies to the device you are using when you set it.

**Does changing my password sign me out on this device?**
No. This device stays signed in. Every other device is signed out.

## Try it

Open **Settings**, choose **Security**, and set automatic sign-out on the computer you use at work. It takes ten seconds and protects your books every day after that.
`,
};

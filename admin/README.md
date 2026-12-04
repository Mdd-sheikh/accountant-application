# Bookwisely Admin (super admin dashboard)

A separate web app for the site owner: see revenue (today, this week, this month, this financial year), how people use
Bookwisely, manage users and their plans, change prices and limits, write blog articles and publish them to the website,
post an announcement bar, and check that every service is healthy. Same look as the main app (white and `#485EB0`).

## Sign-in (separate from customer accounts)

Set these on the **backend** (locally in `backend/.env`, and on Render under Environment):

```
ADMIN_EMAIL=you@yourdomain.com
ADMIN_PASSWORD=a long, unique password
```

Optional: use a hash instead of the plain password: `node backend/scripts/admin-hash.js "your password"` and set
`ADMIN_PASSWORD_HASH=` to the result (then remove `ADMIN_PASSWORD`). `ADMIN_JWT_SECRET` can sign admin sessions with
its own secret (defaults to `JWT_SECRET`).

Admin tokens are signed with a different key from customer tokens, so a customer can never open the admin and an admin
token does nothing on the customer API. Sign-ins are rate limited (10 per 15 minutes) and logged.

## Run it

```
cd admin
npm install
npm run dev        # http://localhost:5174
```

To talk to a local backend instead of the live one, copy `.env.example` to `.env.local` and set
`VITE_API_URL=http://localhost:5000/api`.

## Deploy

Build with `npm run build` and host the `dist` folder (Netlify works: `public/_redirects` is already included).
Use a different address from the main site, for example `admin.yourdomain.com`. The backend must be redeployed first,
because the admin API lives in it (`/api/admin/*`).

## What is in the menu

| Page | What you can do |
|---|---|
| Overview | Money today / week / month / year, users, MRR, signup journey, alerts |
| Revenue | Daily and monthly charts, by plan, all payments with filters, CSV download |
| Usage & growth | Active users, invoices created, where people drop off, top users, who needs a nudge |
| Users | Search and filter; open anyone to change plan, edit, suspend or reactivate |
| Subscriptions | Active, expiring in 7 days, expired; change a plan in two taps |
| Activity feed | Every change customers make, searchable |
| Blog | Write in Markdown, add images, schedule or publish straight to the website |
| Announcement bar | A message on the website and in the app, with an optional link |
| Plans & features | Prices, invoice limits, team size, and which plan unlocks each tool (no deploy needed) |
| System health | Database, email, AI, Razorpay, Cloudinary and Google sign-in status |
| Audit log | A record of everything changed from this dashboard |

## Good to know

- **Active users** are counted from a "last seen" time recorded when someone uses the app. It starts filling in after the
  backend update is deployed.
- **Revenue** counts money received through Razorpay. Plans you set by hand are free and are not counted.
- **Plan changes** you save under Plans & features reach every server within a minute.
- The blog is rendered on the website from the same backend, so it works as soon as you publish. Articles are
  loaded by the browser, so search engines that run JavaScript (like Google) will index them.

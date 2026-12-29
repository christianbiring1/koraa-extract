# Budget Tracker

A private web version of the Notion **Budget Tracker** — built around the
51 / 16 / 7 / 5 / 21 rule, with monthly salaries, 14 budget categories, daily
expenses, and per-account privacy.

Users sign in with **just a name and password**. The first account created is
the administrator; the admin area can create accounts, reset passwords, grant
or remove admin access, and delete accounts.

## The budget rule

Each month's net salary is split across 14 fixed categories (rates sum to 100%):

| Bucket | % | Categories |
| --- | --- | --- |
| Essentials | 51% | Rent 22.3, Food 16, Transport 5.5, Utilities 3, Airtime 1.5, Health 1.5, Household 1.2 |
| Family & Giving | 16% | Family support 11.5, Church & giving 4.5 |
| Debt | 7% | Debt repayment 7 |
| Wants | 5% | Eating out 3, Entertainment 2 |
| Savings | 21% | Emergency fund 14, Goals 7 |

Each category gets its own allocation, spent total, remaining amount, progress
bar, and status (on track / watch / over). Expenses are linked to a category in
a specific month. Currency is set per account (RWF, CDF, or USD) and amounts
are never converted.

## Features

- Register and sign in with a name + password (no email required)
- Every account has its own private months, salary, and expenses
- Dashboard with monthly salary, spending, remaining, savings plan, and bucket
  totals
- 14 category progress lines with green / amber / red status
- Add expenses in a quick dialog, then edit or delete them
- Borrow from a month’s saving plan when the allocated budget is exceeded,
  recorded as a borrowed expense and deducted from savings
- Repay borrowed savings from a dedicated Savings section, with Monday
  reminders for unpaid borrowings once the next month is recorded
- English and French interface with a top-right language switcher
- Light, dark, and system themes from the account menu
- Notification bell and account settings menu
- Transaction table with search, category and payment filters, sortable
  columns, and pagination
- Create new months and edit a month's salary
- Change your name, currency, and password in Settings
- Admin area: create accounts, reset passwords, promote/demote admins, delete
  accounts
- Responsive design with a desktop sidebar and mobile navigation

## Stack

- Next.js 16 (App Router, server components, server actions)
- React 19
- Supabase Postgres (accessed **server-side only** via the service role key)
- `bcryptjs` password hashing and random session tokens in HTTP-only cookies
- Deployed on Vercel (standard Next.js app — no static export)

## Setup

### 1. Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste and run [`supabase.sql`](./supabase.sql).

   This creates `users`, `sessions`, `months`, `transactions`, and
   `savings_repayments`, enables RLS with no public policies, and removes the
   old visit-tracker tables. It also creates the performance indexes used by
   the transaction table. Re-running this file is safe and does not erase your
   budget data.
3. Open **Project Settings → API** and copy:
   - **Project URL**
   - **service_role** secret key (click reveal). This key is for the server only.

### 2. Local development

```bash
cp .env.example .env.local
# fill in SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
npm install
npm run dev
```

Open http://localhost:3000. The first account you register becomes the admin.

> Never expose the service role key in the browser and never rename it with a
> `NEXT_PUBLIC_` prefix. It is only used in server components and server actions.

### 3. Deploy to Vercel

1. Push this repository to GitHub and import it in Vercel.
2. Add these environment variables in the Vercel project:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Deploy. No base path is needed — Vercel serves the app from the domain root.
4. The GitHub Pages workflow was removed; this is now a server-rendered app.

## Admin area

`/admin` is visible only to administrators. From there you can:

- Create an account with a temporary password
- Reset a password (also signs that person out of active sessions)
- Make an account an admin, or remove admin access
- Delete an account and all of its budget data

You cannot remove your own admin access or delete your own account, so there is
always at least one administrator.

## Security notes

- Passwords are hashed with bcrypt; session tokens are stored hashed and expire
  after 30 days.
- Supabase Row Level Security is enabled with no policies; browsers cannot read
  or write any table directly. All access goes through server actions that
  check the signed-in user and ownership of each record.
- Registration is open to anyone who has the URL (as requested for friends and
  family). Use a long password and share the URL privately.

## Customization

- Category names, rates, emoji, and suggested ranges live in
  [`lib/budget.ts`](./lib/budget.ts).
- Colors and layout live in [`app/globals.css`](./app/globals.css).

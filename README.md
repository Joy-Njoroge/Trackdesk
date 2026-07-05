# TrackDesk

An internal IT support tool for tracking equipment (assets), support tickets, and equipment requests across an organization. Built with Next.js (App Router) and Supabase.

## Features

- **Role-based dashboards** for employees, IT technicians, and IT admins
- **Ticketing** — employees raise support tickets, IT staff triage and resolve them, with comments and status tracking
- **Asset management** — inventory of equipment (laptops, printers, etc.), assignment to employees, condition/status/branch tracking
- **Asset requests** — employees request new equipment, IT staff approve/reject and optionally assign an available asset
- **User management** (IT admin only) — create accounts, manage roles, reset passwords, activate/deactivate users
- **Branches** — assets and users are scoped to a branch/location
- **Notifications** — in-app notifications for ticket updates, request decisions, and assignments
- **Auth** — signup, login, forgot/reset password, account settings, all via Supabase Auth

## Tech stack

- [Next.js 14](https://nextjs.org/) (App Router) + TypeScript
- [Supabase](https://supabase.com/) (Postgres, Auth, Row Level Security, Realtime)
- Tailwind CSS + [shadcn/ui](https://ui.shadcn.com/) components

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up Supabase

Create a project at [supabase.com](https://supabase.com), then run the SQL scripts in `scripts/` **in numeric order** via the Supabase Dashboard's SQL Editor (Project → SQL Editor → New Query, paste, Run):

```
01_create_tables.sql
02_create_policies.sql
03_seed_data.sql              (optional — sample data)
05_add_branches_and_asset_numbers.sql
07_add_assigned_date.sql
09_add_users_insert_policy.sql
10_fix_rls_recursion.sql
11_add_cost_columns.sql
13_add_branches_select_policy.sql
14_add_it_staff_user_insert_policy.sql
15_auto_create_profile_trigger.sql
16_create_ticket_comments.sql
17_add_ticket_number.sql
18_signup_always_employee_role.sql
19_create_notifications.sql
20_add_branches_write_policies.sql
21_add_request_number.sql
```

(Files `08_*.mjs` and `12_*.mjs` are one-off Node scripts for importing real inventory spreadsheets, not schema migrations — see the comments at the top of each for usage. Skip these unless you have equivalent data to import.)

This project doesn't use the Supabase CLI, so there's no `supabase migration up` — scripts are applied manually and in order.

### 3. Configure environment variables

Copy `.env.local.example` (or create `.env.local`) with:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Find these under Project Settings → API in the Supabase Dashboard. The service role key is only used server-side (`lib/supabase/admin.ts`, the import scripts) — never expose it to the client.

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deployment

Deployed on [Vercel](https://vercel.com):

1. Import this repository into a new Vercel project.
2. Add the three environment variables above under Project Settings → Environment Variables.
3. Deploy. Vercel builds with `next build` and serves the App Router + edge middleware automatically.

For production email (signup confirmation, password reset) to show your own sender instead of Supabase's default, configure custom SMTP under Supabase → Authentication → SMTP Settings once you have a domain available for it — Supabase's built-in email sender is rate-limited and intended for development only.

## Project structure

```
app/                # Routes (App Router) — employee/, it/, api/, auth pages
components/         # Shared UI components and forms
lib/                # Supabase clients, auth context, realtime context, database helpers
middleware.ts       # Route protection (fast-path; pages also guard client-side)
scripts/            # SQL migrations + one-off data import scripts
```

# LuxeCraft AutoCare CRM — Plan

The spec and source of truth for the CRM. Update the **Build status** section at the end of every step.

## Goal
A simple, minimal CRM for a one-person mobile detailing business, mainly used on a phone in the field.
One user (Ryan). No sample or fake data. Free tiers only.

## Tech
| Piece | Choice | Notes |
|---|---|---|
| App | Next.js (App Router, TypeScript strict) + Tailwind CSS | Mobile-first |
| Hosting | Vercel (Hobby, free) | Auto-deploys from GitHub `main` |
| Database + login | Supabase (Free), region **East US (N. Virginia)** | Email + password login |
| Code | **Private** GitHub repo, e.g. `luxecraft-crm` | |
| Drag and drop | `@dnd-kit` (works with touch) | |

Only two values are needed, both from the Supabase dashboard (Project Settings):
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the "publishable" key, starts with `sb_publishable_`; on older dashboards it is the "anon public" key)

They go in `.env.local` on the computer and in Vercel → Project → Settings → Environment Variables. Never in code or GitHub (`.env.local` is in `.gitignore`). No "service role" key is used, so nothing in the app can bypass security.

## Data model
All tables have `user_id` (defaults to the logged-in user), `created_at`, `updated_at`.
Row Level Security is **on for every table**: a row can only be read or changed when `user_id = auth.uid()`.
All schema changes go through migration files in `supabase/migrations/`.

**contacts** — the customer
- name (required), phone, email, address
- lead_source: `meta` | `referral` | `google` | `other`
- notes (free text)

**vehicles** — belongs to a contact (one contact, many vehicles)
- contact_id, year, make, model (color dropped at Ryan's request)

**jobs** — one card on the pipeline board (a lead/opportunity for one detail job)
- contact_id, vehicle_id (optional), service (free text, e.g. "Full detail")
- stage: `new_lead` → `contacted` → `quoted` → `booked` → `completed`, or `lost`
- quote_amount, final_price (used for revenue), scheduled_date (optional), notes
- booked_at, completed_at, lost_at (set automatically when the card moves; used for analytics)

Why jobs instead of a stage on the contact: a repeat customer can come back for a new detail without losing their history. Adding a new lead creates the contact and its first job (stage "New Lead") in one form.

## Screens (bottom tab bar, big buttons)
1. **Login** — email + password. Public sign-ups are turned off, so only Ryan's account exists.
2. **Contacts** — searchable list; big "+ New lead" button; tap a contact to open the profile.
3. **Profile** — contact details (tap-to-call, tap-to-text, tap-to-email, tap address to open Maps), vehicles, current pipeline stage, job history, notes. Edit and delete.
4. **Pipeline** — 5 columns, swipe sideways between them; drag a card to move it. Every card also has a "Move to…" button (easier than dragging on a small screen) and "Mark lost". A "Lost" view shows lost leads and lets you reopen one.
5. **Analytics** — this week / this month toggle:
   - New leads (new jobs created)
   - Booked (jobs that reached Booked or Completed)
   - Booking rate = booked ÷ new leads
   - Revenue = sum of `final_price` on completed jobs (by completed date)
   - Lead sources: count per Meta / Referral / Google / Other

   Weeks start Monday; all dates use Eastern Time.

## Design
White background, one accent color (default: deep navy `#1E3A8A`, easy to change in one place), dark gray text, buttons at least 48px tall, large text, no clutter. Works as a home-screen web app on the phone.

## Build steps
Each step: build → test it myself → tell Ryan how to test → save to GitHub once it works → update Build status.

0. **Setup** — Ryan signs in to GitHub, Supabase and Vercel. Create the private repo, the Supabase project (East US) and the Vercel project. Ryan pastes the two keys himself where told.
1. **Login + Contacts** — login/logout, contacts table with RLS, add/edit/delete/search contacts, basic profile. First deploy to Vercel so Ryan can test on his phone.
2. **Vehicles** — vehicles table with RLS; add/edit/delete vehicles on the profile.
3. **Pipeline** — jobs table with RLS; "New lead" creates contact + job; board with drag-and-drop, "Move to…", Lost.
4. **Full profile** — stage, job history, job details/prices on the profile.
5. **Analytics** — the numbers above.

## Testing
- Automated tests (Vitest) for phone formatting, the stage-change timestamps and the analytics math (week/month boundaries in Eastern Time, booking rate, revenue).
- Manual check like a user: log in, add a contact, drag a card, confirm the database changed.
- RLS check: confirm a logged-out request can't read any table.
- Any test record is deleted right after testing. No sample data is ever left in the database. If a separate test login is needed, ask Ryan first and delete it afterwards.

## Rules
- No sample or fake data.
- Secrets only in `.env.local` and Vercel environment variables.
- RLS on every table.
- Free tiers only; no new paid tools.
- **Out of scope for now:** the Make scenario "LuxeCraft Speed to Lead", Meta ads, and any automated texting. Do not connect or change them. Make gets connected later as its own step.
- Plain English for Ryan; tell him exactly when to sign in, click or decide.

## Build status
- **Current step:** 8 — "+ New job" on a profile logs a finished job (Completed + price). Built; waiting on Ryan's test.
- **Step 1 (Login & Contacts):**
  - Next.js 16 app, TypeScript strict, Tailwind, mobile-first, navy accent
  - Login (email + password), sign out, every page requires login (`src/proxy.ts` + `requireUser`)
  - Contacts: list with search, add, edit, delete, profile with Call / Text / Email / Maps buttons
  - Migration `supabase/migrations/20261128000001_contacts.sql`: contacts table, RLS on + forced, owner-only policies, anon access revoked
- **Tested:** 21 automated tests pass (phone formatting, contact form checks); type check, lint and production build pass
- **Database:** Supabase project `luxecraft-crm` created (East US), sign-ups turned off, Ryan's login created. Contacts migration applied. Checked: RLS on + forced, 4 owner-only policies, logged-out read/insert return 401, 0 rows.
- **Ryan tested on localhost:** logged in and added contacts; works.
- **GitHub:** private repo, `main` pushed.
- **Vercel:** live at https://luxecraft-crm.vercel.app, env vars set, logged-out visitors redirected to /login (checked).
- **Step 2 (Vehicles):** `supabase/migrations/20261128000002_vehicles.sql` (RLS on + forced, 4 policies; insert/update also require the contact to be yours; logged-out read/insert return 401, checked). Add/edit/delete vehicles from the profile. Color removed (migration 000003) at Ryan's request. 10 new tests (31 total) pass; build passes. Ryan tested; on GitHub and live.
- **Step 3 (Pipeline):** `supabase/migrations/20261128000004_jobs.sql` (RLS on + forced, 4 policies; job must point at your own contact, and its vehicle must belong to that contact; logged-out read/insert return 401, checked).
  - "+ New lead" creates contact + first job (stage New Lead) together; "+ New job" on a profile for repeat customers.
  - Board: 5 columns, swipe sideways; press-and-hold drag (@dnd-kit, touch delay 250ms) or "Move to…" menu on every card; Mark as lost; Lost list with Reopen (returns to the stage it was in).
  - Job page: big stage buttons, edit service / vehicle / quote / final price / appointment date / notes, delete.
  - Stage dates kept for analytics: booked_at (first time Booked or Completed; cleared if moved back before Booked; kept if lost), completed_at (set on Completed, cleared if moved out), lost_at.
  - Completed column shows the last 30 days only; older jobs stay on the profile.
  - Profile shows a basic Jobs list (fuller job history is Step 4).
  - Tests: 29 new (60 total) for stage dates, reopen, money parsing/formatting, job form. Lint + build pass.
  - Claude tested on localhost with a "ZZ TEST LEAD" record: create → drag to Contacted → Move to Completed → Mark lost → Reopen (back to Completed) → stage button Booked; database checked after each. Test contact and job deleted; 0 jobs left.
  - Ryan tested; on GitHub and live.
- **Step 4 (Full profile):** profile now opens with an "at a glance" card: current stage (most recently moved open job; otherwise "Past customer" if any job completed; otherwise "Lost"), total spent (final prices of completed jobs) and jobs done. Job history cards show service, stage, vehicle, date, price (or "No final price" warning) and notes. Then Vehicles, Notes, Details. Logic in `src/lib/customer.ts`; 8 new tests (68 total). Claude tested with a "ZZ TEST PROFILE" record (completed, $850) and deleted it; 0 test rows left.
  - Ryan's request: a job can cover several vehicles. Migration `20261128000005_job_vehicles.sql` adds a `job_vehicles` link table (RLS on + forced; a link is only allowed between your own job and that same customer's vehicle), carries over existing picks, drops `jobs.vehicle_id`, and adds `set_job_vehicles()` (security invoker) to replace a job's vehicles in one step. Job form uses tick boxes (a lone vehicle is pre-ticked on new jobs). Board, job page and profile list every vehicle. First push attempt failed safely (policy referenced an ambiguous column) and rolled back; fixed by qualifying columns. Logged-out read/insert/function call all return 401. Claude tested with a "ZZ TEST MULTI" contact (2 vehicles, tick both, untick one) and deleted it. 72 tests pass.
  - Ryan tested; on GitHub and live.
- **Step 5 (Analytics):** Analytics tab with This week / This month switch (weeks start Monday; boundaries in Eastern Time, daylight saving handled). Tiles: New leads (jobs created), Booked (jobs whose booked date falls in the period, even if later lost), Booking rate (of the period's new leads, share booked so far), Revenue (final prices of jobs completed in the period, with a warning for completed jobs missing a price). Lead sources as a one-color bar list with counts and %. "How these are counted" explainer on the page. Logic in `src/lib/analytics.ts`; 14 new tests (86 total) incl. DST weeks and month/year rollover. Numbers on screen cross-checked against a direct SQL count (2 new leads, 2 booked, $475, referral 2). No test data was needed. No database change.
  - Ryan tested; on GitHub and live. All 5 planned steps done.
- **Step 6 (Make → CRM): done and live.** End-to-end tested 2026-11-28 ~8:24 PM ET with the Meta Lead Ads Testing Tool (Ryan used "Create lead", so the lead had Meta's dummy text, no real phone; nobody was texted). Leads arrived as Meta contacts + New Lead cards with ad/vehicle/timeline/zip in notes; dummy phone went to notes. Test contacts, jobs and intake log rows deleted (back to 10 contacts, 2 jobs). For future tests: use "Preview form" with Ryan's own number, never "Create lead".
  - Scenario 6434018 "LuxeCraft Speed to Lead" (active): Meta lead trigger → router with 3 branches: (1) Quo auto-text to lead (not Messenger $25-off form), (2) Quo alert to Ryan, (3) Google Drive file (not Messenger form). Backup of the blueprint before any change: `claude/make-backups/` (git-ignored; has phone numbers/account IDs).
  - Plan: add a 4th router branch (runs after the other three; existing modules untouched) with one HTTP module → `POST https://luxecraft-crm.vercel.app/api/intake/meta`, header `Authorization: Bearer <secret>`, JSON body (lead_id, created_time, full_name, phone, email, vehicle, timeline, zip, campaign). Error handler = Ignore, so a CRM hiccup can never count toward the scenario's error limit and switch off the auto-texts. All forms go to the CRM, including Messenger $25-off.
  - Built: migration `20261128000006_lead_intake.sql` (applied): `private` schema (not exposed to the API) with `intake_settings` (owner id + SHA-256 hash of the secret) and `intake_events` (Meta lead ids seen, so retries never duplicate); `public.intake_lead()` security definer, callable by anon but refuses without the right secret. Matches existing customers by phone then email; creates a contact (lead source Meta) + New Lead job, or adds a note to their open job instead of a second card. Route `src/app/api/intake/meta/route.ts` (skipped by the login proxy) cleans the payload (`src/lib/intake.ts`, 18 tests; 104 total). Checked: wrong secret refused, private tables unreadable.
  - Secret: generated into `.env.local` as `MAKE_INTAKE_SECRET` (never printed or committed). Its SHA-256 hash is stored in `private.intake_settings` (with Ryan's OK).
  - Local test with Ryan's own number: no/wrong secret → 401; right secret → contact (Meta) + New Lead job; same lead id again → "duplicate"; same person, new lead id → note added to open job; empty lead → 400. Test contact, job and intake log rows deleted.
  - Intake also accepts form fields (Make's form encoding handles quotes/& safely). 107 tests pass.
  - Make updated 2026-11-28 22:39 UTC: 4th router branch, module 17 `http:ActionSendData` (form fields: lead_id, created_time, full_name, phone, email, vehicle, timeline, zip, campaign), error handler 18 = Ignore. Header value left as `Bearer PASTE-SECRET-HERE` for Ryan to paste the secret himself. Scenario still active; branches 1–3 unchanged.
- **Open issues:** none
- **Step 7 (Make cleanup): done** 2026-11-29 01:29 UTC, at Ryan's request, for handoff to the person running his ads (one campaign, one ad). Backup before cleanup: `claude/make-backups/...-before-cleanup.json` (secret blanked out). Scenario is now: trigger "New Meta lead" → router → "Text the lead (Quo)" / "Alert Ryan (Quo)" (one short text; feeder + aggregator removed) / "Send to LuxeCraft CRM" (campaign field removed). Removed: Google Drive branch, Messenger $25-off filters, Black Friday labels, LC-CER-02 field fallbacks. 7 → 4 operations per lead. Every step has an Ignore error handler. Auto-text wording unchanged. Handoff note: `claude/make-handoff.md`. Re-tested 01:31 UTC: success, 4 operations, lead arrived in the CRM (again Meta dummy data, so no real phone; nobody texted). Test lead deleted; back to 10 contacts, 2 jobs.
- **Step 8 (log completed jobs), Ryan's request 2026-11-29:** "+ New job" on a profile now opens "Log a job": service, vehicles, **Price paid (required)**, **Date done** (defaults to today Eastern, no future dates), notes. Saves stage Completed with final_price, completed_at/booked_at = now (today) or noon Eastern on an earlier day, and `logged_as_completed = true` (migration `20261129000001_logged_jobs.sql`). Counts toward revenue and Booked, but not New leads / booking rate. A small "Not done yet? Add it to the pipeline as a lead" link keeps the old New Lead path (`?as=lead`). Eastern-time helpers moved to `src/lib/dates.ts`. 116 tests pass. Not tested on screen by Claude (browser pane was signed out).
- **Step 9 (revenue by source), Ryan's request 2026-11-29:** Analytics shows "Where revenue came from": completed-job revenue in the period split by the paying customer's lead source (Meta / Referral / Google / Other), with $, share and job count; parts always add up to Revenue. Shared one-color bar list used for both revenue and lead sources. 2 new tests (118 total). Not checked on screen by Claude (pane signed out); DB says this month should show Referral $790 (2 jobs), Other $625 (3 jobs).
- **Step 10 (revenue drill-down + history), Ryan's request 2026-11-29:** Revenue tile on Analytics is tappable → `/analytics/revenue`: total, job count, and every completed job in the period (customer, service, date, lead source, price; tap → job; flags jobs with no price). Both pages have a Week/Month switch with ‹ › arrows to page back up to 520 periods (`?offset=-N`) and a "Back to this week" link. `periodRange(..., offset)`, `parseOffset`, `rangeLabel` in `src/lib/analytics.ts`; analytics query now bounded to the period (start and end). 7 new tests (125 total). Cross-checked: this week = 5 jobs, $1,415. Not checked on screen by Claude (pane signed out).
- **Later (Ryan):** maybe a separate quotes feature; keep the Quoted stage, drop "quoted revenue" style numbers (pipeline column totals / card amounts show quotes today).
- **If the ads person stops working with Ryan:** rotate the intake secret (new `MAKE_INTAKE_SECRET`, new hash in `private.intake_settings`, update the Make header).

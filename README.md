# LuxeCraft CRM

Private, mobile-first CRM for LuxeCraft AutoCare. Next.js + Supabase, hosted on Vercel.
The full spec and build status live in [claude/crm-plan.md](claude/crm-plan.md).

## Run on this computer
1. Put the two Supabase values in `.env.local` (never commit this file).
2. `npm install`
3. `npm run dev` and open http://localhost:3000

## Other commands
- `npm test` — automated tests
- `npm run build` — production build check
- `npm run db:push` — apply new files in `supabase/migrations/` to the cloud Supabase database

# Deploying to Vercel

The app is a static single-page app (Vite build in `dist/`) that talks to Supabase from the browser. Vercel only hosts the static files; the database, auth and all permissions live in Supabase.

## One-time setup (about 5 minutes)
1. Push the repository to GitHub (account PavanSuryaChintada). Branch `feat/prototype` holds the work; merge it to `main` when you have reviewed it.
2. In Vercel: **Add New → Project → Import** the repository. Settings are read from `vercel.json`:
   - Framework: Vite · Install: `npm ci` · Build: `npm run build` (typecheck + production build) · Output: `dist`
   - Node.js 20 or newer (set in `package.json` → `engines`).
3. **Environment variables** (Production and Preview), copied from your local `.env`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`

   Only these two. Never add `SUPABASE_SECRET_KEY`, `SUPABASE_DB_PASSWORD`, `SUPABASE_DB_URL` or `SUPABASE_ACCESS_TOKEN` to Vercel: the frontend does not need them and they would grant full database access.
4. Deploy. Note the URL, e.g. `https://welcome-newbie.vercel.app`.
5. In Supabase → **Authentication → URL Configuration**: set **Site URL** to your Vercel URL and keep `https://*.vercel.app/**` in **Redirect URLs** (already added). Password sign-in works without this; it matters for any email link.

## What `vercel.json` does
- Sends every app route (`/events/…`, `/admin`, `/invite/<token>` …) to `index.html`, so deep links and page refreshes work.
- Security headers: a strict Content-Security-Policy (scripts only from this site; network only to Supabase), HSTS, no framing, no MIME sniffing, a strict referrer policy and a locked-down permissions policy.
- Caching: hashed build assets for a year; photos for a week.

## Before the pitch (12 Dec, 14:34 CET = 19:04 IST)
1. Locally: `npm run db:seed` about 30 minutes before the slot. It resets the demo data and places the live, past and upcoming events around the current time.
2. Open the Vercel URL and check: home, `/events`, refresh on an event page, sign in as each demo role (accounts in `HANDOFF.md`).
3. Keep the local version (`npm run dev`) and the screenshots in `docs/pitch/screens/` as a backup.

## Checks that must pass before deploying
`npm run typecheck` · `npm run lint` · `npm run test` · `npm run db:test` · `npm run e2e` (or `npm run verify` for all of them). Then `npm run build` locally to confirm the production build.

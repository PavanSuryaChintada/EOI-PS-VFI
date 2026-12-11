# Handoff

For anyone picking up this project cold.

## What it is

**Welcome Newbie & Community Connect** is a prototype for the Embassy of India in Sweden challenge at Young InnoHack 2026. It is a web app that helps newcomers to Sweden settle in and take part in community life:

- **Module A, Welcome Newbie:** a personalised checklist from pre-arrival to settled, built from the user's situation, municipality and stage. Every information item shows its source, publisher, link and last-checked date, labelled Official or Community.
- **Module B, Community & Event Connect:** find, register for, attend and follow up on events, then join groups.

All data is synthetic. Västerås is the only demo municipality. The app does not imply endorsement by the Embassy of India (R-21) and never states eligibility.

## Where things are

| What | Where |
|---|---|
| Rules for every change | `CLAUDE.md` |
| Build contract (stack, folders, routes, shared modules, schema summary) | `docs/BUILD_CONTRACT.md` |
| Product requirements, tests, UI direction, research, phase plan | `docs/eoi-pack/` (start with `01_PRD.md`) |
| Database schema (source of truth) | `supabase/migrations/*.sql` |
| Architecture | `docs/ARCHITECTURE.md` |
| Personal data fields | `docs/DATA_MINIMISATION.md` |
| Decisions | `docs/DECISIONS.md` |
| What actually runs | `docs/WORKING_VS_PLANNED.md` |
| Facts still to verify | `docs/VERIFICATION_TODO.md` |
| Live progress | `PROGRESS.md` |
| Pitch and NABC | `docs/pitch/` |

## How to run

Requirements: Node.js and npm. Node version: to be completed by the lead.

```sh
npm install
cp .env.example .env      # then fill in the values; never commit .env
npm run db:push           # apply supabase/migrations to the Supabase project
npm run db:seed           # load (or reset) the synthetic demo data
npm run dev               # start the app
```

Tests:

```sh
npm run test              # Vitest unit and component tests
npm run db:test           # SQL tests against the hosted database, inside rolled-back transactions
npm run e2e               # Playwright end-to-end tests with axe
```

`.env` holds server-side values (database URL, secret key, access token) that scripts and tests use. Only the `VITE_*` values reach the browser.

## Demo accounts

All accounts use the password in `DEMO_PASSWORD` in your local `.env`. It is never committed.

| Email | Expected role (confirm against the seed) | Used for |
|---|---|---|
| newcomer@example.com | user | Main demo persona (family with children, recently arrived, Västerås) |
| newcomer2@example.com | user | Second user for the RLS demo |
| organiser@example.com | organiser | Approved organiser with events |
| organiser2@example.com | organiser | A second organiser |
| applicant@example.com | user | Pending organiser application |
| admin@example.com | admin | Approvals, content, moderation, impact dashboard |
| superadmin@example.com | super_admin | Users, roles, audit log, settings |

The profile details of each account are set by the seed. To be completed by the lead once the seed is written.

## Demo script (PRD §12, 3 minutes)

1. As a guest, open the home page and choose "Family with children", "Recently arrived", "Västerås".
2. The checklist appears. Open "Children & school admissions": official link, source and last-checked date.
3. Mark one task done.
4. Find a welcome session in Västerås, register, and see the reminder.
5. After the event: submit feedback; a follow-up resource and a community group are suggested.
6. Show RLS: a second user cannot see the first user's checklist (live query).

Keep a screenshot or recording backup in case the live demo fails (PRD §16–17).

## Known limitations

- The Supabase project is in ap-southeast-2 (Sydney), not the EU. Accepted only because all data is synthetic; a pilot moves to eu-north-1 (D-03).
- Email confirmation is off on the prototype project; production must turn it on with a custom SMTP sender (D-05).
- Reminders are in-app only; no email (Q-10, D-13).
- One municipality (Västerås) in demo data (Q-07, D-19).
- No generative AI; personalisation is rule-based (Q-08, D-15).
- Paid events link out; no payments (Q-09, D-16).
- No integration with government systems (brief §09).
- No photo or file uploads: resources are links.
- Government facts not yet verified are listed in `docs/VERIFICATION_TODO.md`.
- Deleting an organiser's account deletes their organisation and events (see `docs/DATA_MINIMISATION.md`, open items).
- Test results, performance numbers and the deployed URL: to be completed by the lead.

## Deployment

Static build (`npm run build`) on a CDN host; Vercel is proposed and awaits owner confirmation (D-04). Deployed URL: to be completed by the lead.

## Decisions and progress

- Every non-trivial decision, with options and reasons: `docs/DECISIONS.md`.
- Current phase, workstreams and blockers: `PROGRESS.md`.
- What is proven to run: `docs/WORKING_VS_PLANNED.md`.

Commits are made by the owner (PavanSuryaChintada), with no co-author trailer (D-02).

# Progress

## Now

- **Updated:** Fri 11 Dec 2026, 14:35 IST (10:05 CET)
- **Current phase:** Phases 1–3 being built in parallel on the new design system
- **Overall:** about 50%
- **Deadlines:** NABC draft due 18:00 CET = 22:30 IST today. Pitch slot 12 Dec 14:34 CET = 19:04 IST.

Done since last update: owner-requested redesign (D-29) — embassy-portal visual system (royal navy + saffron, institutional header with language / reading options / emergency / search, navy navigation band, title bands, multi-column footer), new Home page (photo hero of Västerås, emergency strip, latest-news strip from real data, audience split, 11 topic tiles, welcome events, how it works, SCB 2025 statistics verified on the SCB API, trust band), new Sign-in and Sign-up layout; 10 licensed Wikimedia Commons photos with credits; content seed loaded (11 areas, 41 sources, 31 items, 29 tasks); work moved to branch `feat/prototype`.

Running now: newcomer pages (onboarding, checklist, information), events (discovery, detail, register, reminders, my events, feedback, live page, certificate, groups, notifications), database test suite, organiser console, admin + super admin consoles. Next: account + privacy pages, then QA (Playwright + axe) as the gate, fresh-eyes review, NABC status fill-in.

## Phases

| Phase | Scope | Done | Status |
|---|---|---|---|
| 0 Foundation | Env, contract, rules, schema, shell, UI kit, seed | 90% | Shell agent finishing |
| 1 Newcomer flow + one event | Onboarding, checklist, info items, one welcome event, register, reminder, feedback, RLS demo | 35% | Pages being built; database side done and smoke-tested |
| 2 Organiser + Admin + moderation + groups | Organiser console, approvals, info editing, reports, groups | 30% | Pages being built; database side done |
| 3 Super admin + audit + export/delete + full RLS matrix | Roles, audit log page, export and delete, RLS tests for every role | 30% | Pages and tests being built; database side done |
| 4 Networking, check-in, Q&A, polls, analytics, recommendations | Live event page, certificate, organiser stats, recommendations | 30% | Pages being built; database side done |
| 5 Tests, review, polish, deploy, pitch | Test run, code and security review, deploy, rehearsal | 15% | DB tests and performance running; NABC drafted |

The database functions for phases 2 to 4 are already in the migration files. Their pages and tests are not written yet, so those phases stay at 0%.

## Workstreams

| Workstream | Owner | Status | Notes |
|---|---|---|---|
| Research & sources | agent | Running | Official sources for the 11 information areas. Unverified facts go to `docs/VERIFICATION_TODO.md`. |
| Pitch & NABC | agent | Running | `docs/pitch/NABC_DRAFT.md` exists. Due 18:00 CET today. |
| Shell & UI kit | agent | Running | Router, layout, guards, i18n, `useQuery`, stores, tokens and UI kit (`src/app`, `src/shared`, `src/state`, `src/styles`). |
| Database & seed | lead | In progress | Core, events, community/governance migration files present. Seed not written. `npm run db:seed` not yet in `package.json`. |
| Newcomer pages | agent | Not started | Home, onboarding, checklist, info. |
| Events pages | agent | Not started | Events, event detail, my events, feedback, groups, notifications, live page and certificate (D-23). |
| Organiser console | agent | Not started | Apply, event form, manage event, stats. |
| Admin & Super admin consoles | agent | Not started | Impact dashboard (D-24), approvals, info editing, reports, users, audit, settings. |
| Account & static pages | agent | Not started | Account (export, delete), accessibility, privacy, terms, sources policy, contact, not found. |
| Tests | agent | Not started | SQL tests on the hosted database, Vitest, Playwright + axe (D-20). |
| Docs & progress | agent | First pass done | Rows in `docs/WORKING_VS_PLANNED.md` are all "In progress" until tests run. |
| Review | agent | Not started | Adversarial code review and security review before release (D-21). |

## Blockers and owner decisions needed

- Hosting: confirm Vercel before deploy (D-04).
- Test stack: Q-13 still pending; D-20 departs from the default in `02_TESTING_REQUIREMENTS.md`.
- Region: prototype in ap-southeast-2, not EU as Q-03 asks (D-03). Accepted for synthetic data only.

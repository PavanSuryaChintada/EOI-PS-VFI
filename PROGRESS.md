# Progress

## Now

- **Updated:** Fri 11 Dec 2026, 09:55 CET
- **Current phase:** Phases 1–4 being built in parallel (foundation done)
- **Overall:** about 40%
- **Next deadlines:** NABC draft and technical validation today, 11 Dec, before 18:00 CET. Updated NABC, prototype, deck, limitations and pilot path on 12 Dec, 13:30–14:00 CET. Pitch slot on 12 Dec, 14:34 CET (3 minutes, demo included).

Done: env, rules, build contract (v1.1), four migrations applied to the hosted database (every table has RLS; privileged actions are SQL functions), generated DB types, auth configured for the demo, 7 demo accounts, demo scenario seed (past, live, upcoming, full, pending and draft events; groups; a reported post), live API smoke test of the security model (guest read-only, owner-only rows, role escalation blocked, capacity enforced, mutual-consent networking), 48 verified sources (41 live), NABC draft (.md + .docx, 2 pages), pitch script and deck outline, decisions/architecture/data-minimisation docs, agent role definitions. Committed in 4 commits.

Running now (parallel agents): app shell finishing; newcomer pages; events + groups + notifications; organiser console; admin + super admin consoles; account + privacy + static pages; trilingual content seed; database test suite (RLS matrix + TC tests + concurrency); performance (query plans).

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

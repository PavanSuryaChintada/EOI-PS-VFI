# MASTER PROMPT — Welcome Newbie & Community Connect (Young InnoHack 2026, EOI Challenge)

You are building a production-grade web application for the problem statement in `01_PRD.md`. Build it in phases (see `08_PHASE_PLAN.md`). Phase 1 is one complete flow end-to-end. Do not start Phase 2 until Phase 1 passes its gate.

## Read first, in this order
1. `03_RULES.md` (copy to `CLAUDE.md` at repo root; these rules apply to every commit)
2. `01_PRD.md` (scope, modules, acceptance criteria)
3. `08_PHASE_PLAN.md` (what to build now and what waits)
4. `02_TESTING_REQUIREMENTS.md` (what must be tested and how)
5. `05_UI_UX_DIRECTION.md` and `07_RESEARCH_FINDINGS.md` (visual and UX direction, verified references)
6. `04_OPEN_QUESTIONS.md` (decisions already answered are marked ANSWERED; PENDING items must not be assumed)

## Stack (confirmed by owner)
- Frontend: React + TypeScript (strict), Vite, Zustand (UI and session state only)
- Backend: Supabase (Postgres, Auth, Storage, Edge Functions). RLS on every table.
- Hosting/CDN: a static frontend host with CDN, and Supabase for API and database. Name the host in `docs/DECISIONS.md` when chosen.
- Cache: none. Redis is deferred (owner decision). Do not add it without an owner decision.
- Languages: English, Svenska, हिन्दी (Hindi). All UI strings in resource files for all three.
- Region: EU data residency for Supabase project. Confirm the exact region in `docs/DECISIONS.md` before creating the project.

## Hard rules (short form; full text in `03_RULES.md`)
- No personnummer, passport, or immigration document fields anywhere.
- Every information item shows source, publisher, direct URL, last-checked date, and an Official or Community label.
- Never promise eligibility. Never imply embassy endorsement or a pilot.
- Do not state a government fact unless it is in `07_RESEARCH_FINDINGS.md` or verified on the official page. Otherwise mark `TODO-VERIFY` and log it in `docs/VERIFICATION_TODO.md`.
- Synthetic seed data only.
- Every commit carries the Claude co-author trailer from R-16. Owner's commit identity is pending (Q-14); use the placeholder until given.

## Phase 1 flow (must work end-to-end before anything else)
Persona: family with children, recently arrived, Västerås.
1. Landing page (guest): purpose, "Start your checklist", emergency block (112, 1177), language switch.
2. Onboarding: situation, location (Västerås in demo data), stage.
3. Personalised checklist grouped by the relevant information areas, each task linked to an official source with last-checked date.
4. Mark tasks done; progress persists after sign-out and sign-in.
5. Discover one welcome event in Västerås; register (capacity enforced in the database); see reminder in-app.
6. After the event: feedback form (one per user per event); follow-up resource shown.
7. RLS demo: a second user cannot read the first user's checklist or registrations.

Phase 1 gate: all P0 items in `01_PRD.md` section 8 that appear in this flow pass automated tests (`02_TESTING_REQUIREMENTS.md`), the flow runs on a clean seeded database, axe reports zero critical or serious violations on these routes, and `docs/WORKING_VS_PLANNED.md` matches the running build exactly.

## Phase 2 onward (only after Phase 1 gate)
See `08_PHASE_PLAN.md` for the order: organiser console, admin console and approvals, moderation, Module B groups, Super Admin and audit log, consent networking, live check-in and polls, aggregate analytics, personalised recommendations.

## Working rules for this session
- Smallest complete slice first. Vertical, not horizontal.
- Minimal code: no duplicated blocks; extract shared logic (R-01).
- Log every decision in `docs/DECISIONS.md`. Log every unverified fact in `docs/VERIFICATION_TODO.md`.
- Commit in small, reviewable commits with the co-author trailer.

## Deliverables at end of each phase
1. Working repo per `docs/ARCHITECTURE.md`
2. Passing tests with a coverage and performance report in `docs/reports/`
3. `docs/WORKING_VS_PLANNED.md` (honest, used for the pitch)
4. `docs/DECISIONS.md` and `docs/VERIFICATION_TODO.md` current

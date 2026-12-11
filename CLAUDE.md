# CLAUDE.md — Welcome Newbie & Community Connect

> This file governs this repository. `C:\Users\prave\Downloads\CLAUDE.md` (Q-ResQ NER, landslides)
> belongs to a different project and does NOT apply here. Where they differ, this file wins.
>
> Build contract (folders, routes, shared APIs, ownership): `docs/BUILD_CONTRACT.md`.
> Specs: `docs/eoi-pack/` (PRD, testing, UI/UX direction, research, phase plan).
> Schema source of truth: `supabase/migrations/*.sql`. DB types: `src/shared/db.types.ts` (generated, never hand-edit).

# Engineering Rules (CLAUDE.md-equivalent) — READ AND FOLLOW

These rules apply to every change. If a rule conflicts with a request, stop and record the conflict in `docs/DECISIONS.md`.

## Code quality (Ponytail: lean code, no bloat)
- R-01 **No repetition.** If a block appears twice, extract it. Shared logic lives in `src/shared` or a Supabase SQL function. Review your own diff for duplication before each commit.
- R-02 **No dead code, no speculative abstractions.** Delete unused exports, feature flags for unshipped work, and commented-out code.
- R-03 **TypeScript strict.** No `any` (use `unknown` + narrowing). No non-null assertions without a comment. Types for DB rows are generated from the schema (`supabase gen types`), not hand-written.
- R-04 **Small functions, named after what they do.** Prefer pure functions in `src/domain`.

## Database and security
- R-05 **Normalise first.** 3NF for core entities. Any denormalised column needs a comment with the reason and the sync mechanism.
- R-06 **RLS on every table.** Enable RLS in the same migration that creates the table. Add policies and pgTAP tests in the same PR. No table without a test.
- R-07 **Index every foreign key** and every column used in a WHERE, JOIN, or ORDER BY on a screen. Check with EXPLAIN ANALYZE; commit the plan for the top 10 queries under `docs/perf/`.
- R-08 **Migrations only.** Never edit the production schema by hand. Each migration is idempotent-safe and reviewed.
- R-09 **Authorisation on the server.** Client-side checks are UX only. Privileged actions go through SQL functions or Edge Functions that re-check the caller's role.
- R-10 **No secrets in the repo or client bundle.** Service-role keys never reach the browser. Use `.env.example` with placeholders only.
- R-11 **No personnummer, passport numbers, or immigration document fields** in schema, forms, logs, seed data, or screenshots (brief §09).
- R-12 **No cache layer in Phase 1.** Redis is deferred by owner decision. Any caching must be measured and approved first.

## Frontend
- R-13 **Zustand** for UI/session state. Keep server data in one place (Supabase queries with a documented caching approach). Slices are small and typed.
- R-14 **Accessibility by default.** Semantic HTML, labels on all inputs, focus states visible, colour contrast AA, no information conveyed by colour alone.

## Content and trust
- R-15 **Every information item shows** source, publisher, direct URL, and last-checked date. Official and Community content are visibly different. Never state eligibility as a promise.
- R-16 **Authorship.** Commits are made under the owner identity (git user PavanSuryaChintada). **No `Co-authored-by` trailer and no Claude attribution** in commits or PR bodies. Owner decision, 11 Dec 2026 (answers Q-14; supersedes the trailer in the original pack).
- R-17 **Commit hygiene.** Small commits; imperative subject line under 72 characters; body explains why. Never force-push to `main`.

## Decisions and honesty
- R-18 **Don't assume.** If a fact about a government service, law, deadline, fee or eligibility is not verified from an authoritative source, mark `TODO-VERIFY` and log it in `docs/VERIFICATION_TODO.md`.
- R-19 **Log decisions.** Every non-trivial choice goes to `docs/DECISIONS.md` with date, options, choice, and reason.
- R-20 **Report honestly.** `docs/WORKING_VS_PLANNED.md` lists exactly what runs. Do not claim a feature works unless a test or a recorded demo proves it.
- R-21 **Brand and symbols.** Do not reproduce official government emblems or logos unless the owner supplies written permission and the asset. Do not imply embassy endorsement.

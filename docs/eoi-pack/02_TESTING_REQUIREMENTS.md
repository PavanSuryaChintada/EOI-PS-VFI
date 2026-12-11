# Testing Requirements

Tools (proposed, confirm in Q-13): **Vitest** (unit), **React Testing Library** (components), **Playwright** (E2E + visual), **pgTAP** (database, RLS, functions), **axe-core** (accessibility), **Lighthouse CI** (performance), **k6** (load, optional).

## 1. Test pyramid and minimum coverage
| Layer | Scope | Gate |
|---|---|---|
| Unit | Pure logic: checklist rules, filters, validators, state slices | ≥ 85% line coverage on `src/domain` and `src/state` |
| Component | Forms, event cards, checklist items, role-gated UI | Every interactive component has a test |
| Database (pgTAP) | Every table's RLS policies for every role; constraints; triggers; functions | 100% of tables have policy tests |
| E2E (Playwright) | Demo script + each P0 FR | All P0 flows green in CI |
| Accessibility (axe) | Every route in the router | 0 critical / serious violations |
| Performance (Lighthouse CI) | Home, onboarding, checklist, event list, event detail | Mobile performance ≥ 85 |
| Load (k6, optional) | Event list and registration at 200 concurrent users | p95 ≤ 300 ms reads; no double-booking |

## 2. RLS test matrix (mandatory)
For each table, test these actors: anonymous, guest, registered user (own), registered user (other), organiser (own events), administrator, super admin.
- SELECT: each actor sees exactly the rows the policy promises, nothing more.
- INSERT/UPDATE/DELETE: each actor either succeeds or is denied, as specified.
- Cross-tenant leakage: user B cannot read user A's `user_checklist_tasks`, `event_registrations`, `event_feedback`, or saved items.
- Anonymous users cannot write any table.
- Role escalation: a user cannot update their own `role` column (test must fail the attempt).

## 3. Functional test cases (P0)
| ID | Test | Expected |
|---|---|---|
| TC-01 | Onboard: family with children, recently arrived, Västerås | Checklist contains school admission and welcome-event items; links are from the verified source set |
| TC-02 | Checklist persistence | Mark done → sign out → sign in → still done |
| TC-03 | Guest browse | Public info and events visible; save/register buttons prompt sign-in |
| TC-04 | Information item | Shows source name, publisher, URL, last-checked date, Official/Community label |
| TC-05 | Stale source | Item with last-checked older than threshold shows stale warning |
| TC-06 | Event filter | Combined filters return only matching events (city, date, language, format, accessibility) |
| TC-07 | Registration at capacity | Last seat succeeds; next attempt rejected; no double-booking under concurrent requests (DB test) |
| TC-08 | Reminder | Reminder created at configured lead time before start |
| TC-09 | Post-event feedback | Feedback saved once per user per event; duplicate blocked |
| TC-10 | Organiser submission | Submitted event stays "pending" until admin approval; not publicly listed before approval |
| TC-11 | Admin approval | Approved event becomes visible; audit log row written |
| TC-12 | Consent networking | Attendee list hidden unless attendee opted in |
| TC-13 | Report content | Report creates moderation item; admin can hide |
| TC-14 | Language switch | All visible UI strings change; no missing-key placeholders |
| TC-15 | Prohibited fields | Schema test: no column or form field named personnummer / passport / immigration document (regex + review list) |
| TC-16 | Data export & delete | User can download own data and delete account; deletion cascades as specified |

## 4. Non-functional tests
- **Security:** dependency audit (no critical CVEs at release); secret scan on repo; CSP header test; no service-role key in client bundle (build-artifact grep in CI).
- **Accessibility:** axe on every route; keyboard-only run of demo script; screen reader smoke test (VoiceOver or NVDA) on one flow.
- **Responsive:** Playwright at 375 px, 768 px, 1280 px widths.
- **Performance:** Lighthouse mobile profile on core pages; bundle size budget (initial JS ≤ 200 KB gzip **[PROPOSED]**); query plans committed for top 10 queries.
- **Database performance:** EXPLAIN ANALYZE on top queries; no sequential scan on tables > 10k rows for indexed filters.
- **Resilience:** Supabase slow → loading states, no blank screens.

## 5. Test data
- Synthetic seed only: `supabase/seed.sql` with fictional users, fictional organisers, real-format but fictional event data. Municipality data limited to public names.
- No personnummer-shaped strings in seed (CI check).

## 6. CI pipeline (order)
1. Install → typecheck (`tsc --noEmit`) → lint (ESLint, zero warnings)
2. Unit + component tests
3. Start local Supabase → apply migrations from scratch → pgTAP
4. Playwright E2E (demo script + P0)
5. axe + Lighthouse CI
6. Build; bundle-size check; secret scan
Any failure blocks merge.

## 7. Definition of done for a feature
- Code + tests + migration (if any) + RLS tests + docs updated
- Acceptance criterion from PRD referenced in the PR
- No TODO without a ticket line in `docs/DECISIONS.md`

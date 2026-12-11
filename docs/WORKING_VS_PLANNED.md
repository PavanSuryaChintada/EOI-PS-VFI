# Working vs planned

What actually runs, and nothing more (R-20). A row moves to **Working** only when a named test passes or a recorded demo shows it. **Partial** means some of it runs and the Notes say which part. **Planned** means not in this build.

Last updated: 11 Dec 2026, 08:50 CET. Nothing has been tested yet. Every row is **In progress** until the lead updates it after the test run. Notes say where the work is, not that it works.

## Functional requirements

| ID | Requirement | Priority | Status | Evidence | Notes |
|---|---|---|---|---|---|
| FR-01 | Sign up / sign in; guest journey without account | P0 | In progress | — | Email and password (D-05). Shell agent owns `src/features/auth`. Profile created by `handle_new_user()` trigger (migration written). |
| FR-02 | Onboarding: situation, location, stage | P0 | In progress | — | `/start`, newcomer agent. Guest choices in `useOnboarding`. |
| FR-03 | Personalised checklist from rules (situation × stage × location) | P0 | In progress | — | `checklist_for()` written in core migration. Seed not written yet. |
| FR-04 | Information item with source, publisher, last-checked date, Official/Community label | P0 | In progress | — | `/info/:areaId/:slug`. Sources pending verification (`docs/VERIFICATION_TODO.md`). |
| FR-05 | Mark tasks done; save items; persist | P0 | In progress | — | `user_checklist_tasks`, `saved_items` with owner-only RLS (migration written). |
| FR-06 | Event discovery with filters | P0 | In progress | — | `/events`, events agent. Indexes on status, start, municipality, category, languages. |
| FR-07 | Event detail: organiser, verified badge, agenda, location, format | P0 | In progress | — | `/events/:id`, events agent. |
| FR-08 | Register; capacity check; confirmation | P0 | In progress | — | `register_for_event()` with row lock and capacity CHECK (D-10, migration written). |
| FR-09 | Reminders (in-app) | P0 | In progress | — | Reminder notification stored on registration, due 24 h before start (D-13). Email reminders planned (Q-10). |
| FR-10 | Post-event feedback and follow-up resources | P0 | In progress | — | `event_feedback` (one per user per event, after end), `event_resources`. |
| FR-11 | Join/leave community groups | P1 | In progress | — | `community_memberships`, `/groups`. |
| FR-12 | Organiser: create event, submit for approval, see registrations | P0 | In progress | — | Organiser console, organiser agent. `event_registrants()` written. |
| FR-13 | Admin: approve organisers/events; edit info items; set last-checked | P0 | In progress | — | Admin console, admin agent. `review_event()`, `review_organiser()` written. |
| FR-14 | Super admin: manage admins; view audit log | P1 | In progress | — | `/super`, `/super/audit`. `set_user_role()`, `list_users()`, audit triggers written. |
| FR-15 | Moderation: report content; hide/remove | P1 | In progress | — | `reports`, `resolve_report()` written. |
| FR-16 | Consent-based attendee networking | P2 | In progress | — | `event_attendees()` with mutual opt-in written. Page `/events/:id/live` (D-23). |
| FR-17 | Live check-in and polls | P2 | In progress | — | `check_in()`, polls, Q&A written. Page `/events/:id/live` (D-23). |
| FR-18 | Aggregate organiser analytics | P1 | In progress | — | `organiser_stats()`, `event_feedback_summary()` written. |
| FR-19 | Multilingual UI (en, sv, hi) | P1 | In progress | — | Typed `defineStrings()` (D-06). |
| FR-20 | Accessibility: keyboard, screen reader, contrast, reduced motion | P0 | In progress | — | axe and keyboard checks planned in Playwright; screen-reader smoke test per `02_TESTING_REQUIREMENTS.md` §4. |
| FR-21 | Personalised event recommendations | P2 | In progress | — | `recommended_events()` rule-based, no AI (D-15). |

## Test cases

| ID | Test | Status | Evidence | Notes |
|---|---|---|---|---|
| TC-01 | Onboard family + recently arrived + Västerås → tailored checklist | In progress | — | Needs seed data. |
| TC-02 | Checklist persists across sign-out and sign-in | In progress | — | E2E. |
| TC-03 | Guest browse; save and register prompt sign-in | In progress | — | E2E. |
| TC-04 | Information item shows source, publisher, URL, last-checked, label | In progress | — | Component + E2E. |
| TC-05 | Stale source shows warning | In progress | — | Threshold `stale_after_days` = 90 (D-14). |
| TC-06 | Combined event filters | In progress | — | Unit + E2E. |
| TC-07 | Capacity: last seat succeeds, next rejected, no double-booking under concurrency | In progress | — | SQL test on the hosted database (D-20). |
| TC-08 | Reminder at configured lead time | In progress | — | SQL test. |
| TC-09 | Feedback once per user per event | In progress | — | SQL test + E2E. |
| TC-10 | Submitted event stays pending, not public | In progress | — | SQL test (RLS). |
| TC-11 | Admin approval publishes event; audit row written | In progress | — | SQL test. |
| TC-12 | Attendee list hidden without opt-in | In progress | — | SQL test on `event_attendees()`. |
| TC-13 | Report creates moderation item; admin can hide | In progress | — | SQL test on `resolve_report()`. |
| TC-14 | Language switch; no missing keys | In progress | — | Compile-time via `defineStrings()` plus E2E. |
| TC-15 | No prohibited fields in schema or forms | In progress | — | See `docs/DATA_MINIMISATION.md`. |
| TC-16 | Data export and account delete with cascade | In progress | — | `export_my_data()`, `delete_my_account()` written. |

## Not in this build

- Email reminders (Q-10), real payments (Q-09: external link only), generative AI (Q-08), live government integrations (brief §09).
- EU data residency: the prototype runs in ap-southeast-2 (D-03).
- Photo and image uploads: no Storage bucket in the schema.

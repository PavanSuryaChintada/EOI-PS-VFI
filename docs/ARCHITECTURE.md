# Architecture

Status: describes the build contract (`docs/BUILD_CONTRACT.md`, v1.0) and the three migrations in `supabase/migrations/` as of 11 Dec 2026. Where the frontend is not yet written, this file describes the contract, not running code. What actually runs is tracked in `docs/WORKING_VS_PLANNED.md`.

## Components

| Component | What it is | Notes |
|---|---|---|
| Web client | React 19 + TypeScript (strict) single-page app, built with Vite | Static files only. Every page is a lazy-loaded route (`src/app/routes.tsx`). |
| Static host | CDN host serving the built files | Vercel proposed, deploy pending owner confirmation (D-04). |
| Supabase Auth | Email and password sign-in, issues a JWT per session | Email confirmation off on the prototype project (D-05). |
| PostgREST | Supabase's REST layer over Postgres | Tables at `/rest/v1/<table>`, SQL functions at `/rest/v1/rpc/<name>`. Called through `@supabase/supabase-js`. |
| Postgres | System of record | 28 tables, RLS enabled on all 28, SQL functions for every privileged action, triggers for audit, notifications and author names. |
| Node scripts | `db:push`, `db:seed`, `db:test`, `db:types` | Run on a developer machine only. Use `SUPABASE_DB_URL` and server-side keys from `.env`. Never bundled. |

There is no application server, no Edge Function, no Storage bucket and no cache layer (R-12) in the current schema.

## Diagram

```
                 static files (HTML, JS, CSS, self-hosted fonts)
 Browser  <-------------------------------------------------------  CDN host (Vercel proposed)
 (React SPA)
    |
    |  HTTPS. Publishable key + the user's JWT. Never the secret key.
    v
 Supabase project (ap-southeast-2 for the prototype, D-03)
    +-- Auth ........ email + password, JWT
    +-- PostgREST ... /rest/v1/<table>   /rest/v1/rpc/<function>
    +-- Postgres
          +-- RLS policies on every table (role from profiles.role via my_role())
          +-- SQL functions: register_for_event, review_event, set_user_role, ...
          +-- Triggers: audit_change, notify_event_update, set_*_author, create_checkin_code
          +-- app_settings: stale_after_days = 90, reminder_lead_hours = 24

 Developer machine: node scripts (db:push, db:seed, db:test, db:types) --SUPABASE_DB_URL--> Postgres
```

## Role model

Roles: `app_role` enum (`user`, `organiser`, `admin`, `super_admin`) stored in `profiles.role`. A guest is a visitor without a session. Route guards in the client are UX only; the database enforces every permission.

| Role | How you get it | What it can do (enforced in the database) |
|---|---|---|
| Guest (no session) | Default | Read reference data (municipalities, info areas, sources, published info items, checklist tasks and rules), approved events with their resources and updates, approved organisers, visible communities and member counts. Call `checklist_for()` and `recommended_events()`. Cannot write any table (all writes revoked from `anon`). Onboarding choices and progress stay in the browser until sign-in. |
| User | Sign-up (`handle_new_user()` creates the profile) | Everything a guest can do. Edit own profile preferences (not role). Mark checklist tasks done, save items. Register, cancel, opt in to networking per event, check in with the venue code. Give feedback once after an event they registered for. Ask questions and vote in polls at events they are registered for. Join and leave groups, post in groups they belong to. Report content. Read own notifications. Apply to become an organiser. Export and delete own data. |
| Organiser | Admin approves the application in `review_organiser()` | Create and edit own events in `draft` or `pending` only (editing sends an approved event back to review). Delete own draft or rejected events. Read own event's registrations and check-in code, mark attendees checked in, post programme updates (notifies registrants), add resources, run polls, answer questions, cancel own event. See aggregates: `organiser_stats()`, `event_feedback_summary()` (comments only where the attendee consented). |
| Admin | Super admin sets it with `set_user_role()` | Approve or reject organisers (`review_organiser()`) and events (`review_event()`). Edit information areas, items, sources (including last-checked date), checklist tasks and rules, municipalities, communities. Resolve reports (`resolve_report()`: hide or dismiss). Read the impact dashboard `platform_metrics()` (aggregates). Read profile rows, feedback rows, memberships, registrations and posts for moderation and review. |
| Super admin | Seeded; another super admin can grant it | Everything an admin can do. Change any other user's role (`set_user_role()`, not their own). List users with email and last sign-in (`list_users()`). Read the audit log. Edit `app_settings`. |

## Main journey: data flow

1. **Onboarding (guest).** Situation, municipality and stage are kept in `useOnboarding` (browser localStorage). On sign-up or sign-in they are copied into `profiles` if the profile is empty.
2. **Checklist.** The client calls `checklist_for(p_situation, p_stage, p_municipality)`. It returns `checklist_tasks` with at least one matching `checklist_rules` row (a null rule column means "any"), ordered by information area, then task. Each task links to an info item and a source, which carry publisher, URL and `last_checked`.
3. **Mark done.** Insert or delete a row in `user_checklist_tasks` (row exists = done). RLS limits this to the user's own rows. Guests see a prompt to sign in to save.
4. **Event discovery.** Select from `events`. RLS returns only `approved` events to the public, plus the caller's own organisation's events and events they are registered for. Filters use indexed columns (status, starts_at, municipality, category, languages). `recommended_events()` suggests upcoming events in the user's municipality or online, for their situation, welcome sessions first.
5. **Register.** `register_for_event(p_event)` locks the event row, rejects if not approved, started or full, inserts or re-activates the registration, increments `registered_count` (CHECK `registered_count <= capacity`), and stores a `reminder` notification due `reminder_lead_hours` before the start (D-10, D-13).
6. **Reminder.** The notifications page reads the user's own `notifications` rows with `due_at <= now()` and can set `read_at`.
7. **Feedback.** Insert into `event_feedback`. The policy allows it only for registered users after the event has ended; the primary key `(event_id, user_id)` blocks a second entry. Follow-up resources come from `event_resources`; recordings require `consent_confirmed`.
8. **Follow-up group.** Communities are filtered by municipality and situation. Joining inserts a `community_memberships` row; members can read and write posts in that group.

## Security model

- **RLS on every table.** Enabled in the same migration that creates the table (R-06). Policies use `(select auth.uid())` and role helpers `my_role()`, `is_admin()`, `is_super_admin()`. The helpers are `security definer`, so they read the caller's role without recursive RLS.
- **Column privileges.** Table-wide insert and update are revoked, then granted column by column. Users can update only their own profile preferences, never `role`. Organisers cannot write `registered_count` or review fields. Users can write only `read_at` on notifications. Authors cannot set `author_name`, `hidden` or `answer`. Reporters cannot set `status` or `resolved_by`.
- **Writes through functions.** `event_registrations` has no direct write grant; only the registration functions change it. Role changes go only through `set_user_role()` and `review_organiser()` (D-18).
- **Functions re-check the caller.** Every privileged `security definer` function checks the role or ownership before acting (`forbidden` otherwise) and sets `search_path = ''`. Functions that need a signed-in caller are not executable by `anon`. Trigger functions are not executable by anyone.
- **Grant hardening.** `anon` cannot insert, update or delete any table. Nobody but the owner has TRUNCATE, REFERENCES or TRIGGER.
- **Audit.** `audit_change()` writes `audit_log` rows on changes to roles, settings, info sources, info items, checklist tasks, communities, and on status changes of organisers, events and reports. Readable by super admin only.
- **Secrets.** The browser gets only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The secret key, database URL and access token are server-side only (R-10). `.env` is git-ignored.
- **Check-in codes** live in `event_checkin_codes`, readable only by the event's organiser and admins (D-11).

## Privacy model

- **No prohibited fields.** No personnummer, passport number or immigration document field in schema, forms, seed or logs (R-11). Checked by TC-15. See `docs/DATA_MINIMISATION.md`.
- **Owner-only personal rows.** Checklist progress, saved items, poll votes and notifications are readable only by their owner. Admins see these only as counts in `platform_metrics()`.
- **Scoped access for staff.** Registrations are readable by the user, the event's organiser and admins. Feedback rows are readable by the user and admins; organisers get aggregates and only the comments attendees consented to share. Profiles are readable by the owner and admins.
- **Consent-based networking.** `event_attendees()` returns display name and situation only for attendees who opted in both on their profile and for that event, and only to a caller who has opted in too (mutual).
- **Export and delete.** `export_my_data()` returns the user's account email, profile and every personal row as JSON. `delete_my_account()` frees the user's seats and deletes the auth user, which cascades to the profile and personal rows. Rows that must survive (audit log, reports, events created or reviewed) keep the row and set the user reference to null. If the user owns an organisation, the organisation and all its events are deleted too, with every attendee's registrations, feedback, questions and notifications for those events.
- **Region.** The prototype runs in ap-southeast-2 with synthetic data only; the pilot moves to eu-north-1 (D-03).

## Internationalisation

- UI languages: English, Swedish, Hindi (Q-05). Strings live in `src/features/<feature>/strings.ts` through `defineStrings()`; a missing sv or hi key is a compile error (D-06).
- Database content that needs translation is `jsonb` `{ "en", "sv", "hi" }` with `en` required; `loc()` falls back to English (D-08). Organiser-written event text is stored in the language the organiser writes it in.
- Dates and times are formatted in `Europe/Stockholm`, 24-hour, per language. Fonts: Source Sans 3 and Noto Sans Devanagari, self-hosted.
- Database functions raise stable snake_case error codes (`event_full`, `not_signed_in`, ...) that the client maps to translated text.

## Accessibility

- Target: WCAG 2.2 AA (PRD §9). Rules in `docs/BUILD_CONTRACT.md` §5 and `05_UI_UX_DIRECTION.md`: semantic HTML, labelled inputs, visible 3px focus ring, AA contrast, meaning never by colour alone, touch targets at least 44px, 150ms fades only and none with reduced motion.
- Reading options (text size, line spacing, high contrast, reduced motion) are stored in `useUi` and applied as `data-*` attributes on `<html>`.
- Icons from `lucide-react` always have a visible label or accessible name (D-22). Dialogs (`Sheet`) trap focus.
- Checked by axe in Playwright on every route (target: zero critical or serious violations), plus a keyboard-only run of the demo script.

## Performance approach

- Indexes on every foreign key and every filter or sort column used by a screen (R-07), for example `events (status, starts_at)`, `events (municipality_id, starts_at)`, GIN on `events.languages`, `notifications (user_id, due_at desc)`.
- Policies wrap `auth.uid()` and role helpers in `(select ...)` so Postgres evaluates them once per query, not once per row.
- Seats left come from the `registered_count` column, so listing events never counts registrations.
- Every page is lazy-loaded, so console code (organiser, admin, super admin) is not in a newcomer's initial bundle.
- No cache layer (R-12) and no client cache (D-09).
- Targets (PRD §9, proposed): LCP at most 2.5 s on mid-range mobile over 4G; list and search p95 at most 300 ms at demo volume; initial JS at most 200 KB gzip. Query plans for the top 10 queries go in `docs/perf/` (R-07). Not measured yet.

## Pilot path

- New Supabase project in eu-north-1 (Stockholm); re-run migrations and seed (D-03).
- Enable email confirmation with a custom SMTP sender (D-05). Add email reminders (Q-10).
- More municipalities beyond Västerås (Q-07); municipality-specific info items and checklist rules already exist in the schema.
- Content partners (municipalities, universities, community organisations) maintain events as organisers; administrators keep sources checked against the 90-day stale threshold.
- Phase 5 work: load test, security review, screen-reader audit, operations runbook, backup restore test.

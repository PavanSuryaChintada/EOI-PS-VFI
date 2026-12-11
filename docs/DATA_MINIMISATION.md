# Data minimisation

Every field that holds personal data, why a feature needs it, who can read it, and what happens to it when the account is deleted. Source: `supabase/migrations/` (core, events, community_governance) as of 11 Dec 2026. Update this file in the same change as any migration that adds a personal field (PRD §7).

"Admin" means `admin` and `super_admin`. "Cascade" means the row is deleted when the user calls `delete_my_account()`, which deletes the auth user, which cascades to `profiles` and then to every row referencing the profile with `on delete cascade`.

## Prohibited data

The platform never stores, asks for or displays:

- personnummer (Swedish personal identity number)
- passport numbers
- immigration documents (residence permit cards, decisions, visas or any other immigration document)

Information pages may explain these processes (for example, how population registration works). They never collect the number or the document.

How it is enforced:

1. **Schema.** No such column exists in any migration. `profiles` carries a comment naming R-11.
2. **TC-15 schema test (not yet written).** Specified to scan `information_schema.columns` for column names matching personnummer, passport or immigration document patterns and fail on any match, and to check form field names in the client against the same pattern list.
3. **Seed check.** No personnummer-shaped strings in seed data (`02_TESTING_REQUIREMENTS.md` §5).
4. **Review.** The code review and the security review before release check schema, forms, logs, seed and screenshots against this list.

Residual risk: free-text fields (display name, feedback comment, questions, posts, report reason) cannot stop a user from typing an ID number. Moderation (report and hide) is the control.

## Account (Supabase Auth, `auth.users`)

| Field | Why the feature needs it | Who can read it | Retention / deletion |
|---|---|---|---|
| `email` | Sign-in and account identity (D-05) | The user; super admin through `list_users()`; included in `export_my_data()` | Deleted with the account |
| password (hashed by Supabase Auth) | Sign-in | Nobody (Auth stores a hash) | Deleted with the account |
| `raw_user_meta_data.display_name`, `.language` | Copied into the profile at sign-up | Not exposed through the API | Deleted with the account |
| `last_sign_in_at`, `created_at` | Account administration | Super admin through `list_users()`; `created_at` in export | Deleted with the account |

## Profile (`profiles`)

| Field | Why the feature needs it | Who can read it | Retention / deletion |
|---|---|---|---|
| `id` | Links all of the user's rows | The user, admins | Cascade from the auth user |
| `display_name` (optional, max 80) | Account page; copied as author name onto posts and questions (D-12); shown to consenting attendees and to the event's organiser | The user, admins; organiser of an event the user registered for (via `event_registrants()`); attendees with mutual networking opt-in (via `event_attendees()`) | Cascade. Copies on posts and questions are deleted with those rows (cascade) |
| `role` | Authorisation | The user, admins; changes written to `audit_log` | Cascade |
| `situation` | Personalised checklist and recommendations (FR-02, FR-03, FR-21) | The user, admins; attendees with mutual networking opt-in | Cascade |
| `stage` | Personalised checklist (FR-03) | The user, admins | Cascade |
| `municipality_id` | Personalised checklist and nearby events | The user, admins | Cascade |
| `language` | UI language (FR-19) | The user, admins | Cascade |
| `networking_opt_in` (default false) | Profile-level consent for networking (FR-16) | The user, admins | Cascade |
| `created_at`, `updated_at` | Record keeping; counts in `platform_metrics()` | The user, admins | Cascade |

## Checklist and saved items

| Table.field | Why the feature needs it | Who can read it | Retention / deletion |
|---|---|---|---|
| `user_checklist_tasks.user_id`, `task_id`, `done_at` | Progress survives sign-out and sign-in (FR-05, TC-02) | The user only; admins see counts in `platform_metrics()` | Cascade |
| `saved_items.user_id`, `info_item_id`, `created_at` | Save information to return later (FR-05) | The user only; admins see a count | Cascade |

## Organiser applications (`organisers`)

| Field | Why the feature needs it | Who can read it | Retention / deletion |
|---|---|---|---|
| `owner_id` | Who runs the organisation; grants the organiser role on approval | The owner, admins; public once approved | Cascade. **Deleting the owner's account deletes the organisation and all its events**, with every attendee's registrations, feedback, questions, poll votes and notifications for those events |
| `name`, `kind`, `website`, `description` | Organisation identity and Verified label (PRD §6.1) | The owner, admins; public once approved | As above |
| `status`, `review_note`, `reviewed_at` | Approval workflow (FR-13) | The owner, admins; public once approved | As above. Status changes are in `audit_log` |

## Events (staff references only)

| Field | Why the feature needs it | Who can read it | Retention / deletion |
|---|---|---|---|
| `events.created_by` | Accountability for who created the event | Anyone who can see the event | Set to null when that account is deleted |
| `events.reviewed_by`, `reviewed_at`, `review_note` | Accountability for approval (TC-11) | Anyone who can see the event | `reviewed_by` set to null when that account is deleted |

## Registrations (`event_registrations`)

| Field | Why the feature needs it | Who can read it | Retention / deletion |
|---|---|---|---|
| `user_id`, `event_id`, `status`, `created_at` | Registration and capacity (FR-08); reminders; feedback eligibility | The user, the event's organiser, admins | Cascade (seat freed first by `delete_my_account()`) |
| `networking_opt_in` (default false) | Per-event networking consent (FR-16) | The user, the event's organiser, admins | Cascade; reset to false on cancellation |
| `checked_in_at` | Attendance, check-in (FR-17), certificate (D-23), attendance metric | The user, the event's organiser, admins; counts in `organiser_stats()` and `platform_metrics()` | Cascade |

## Feedback (`event_feedback`)

| Field | Why the feature needs it | Who can read it | Retention / deletion |
|---|---|---|---|
| `user_id`, `event_id` | One feedback per user per event (TC-09) | The user, admins | Cascade |
| `rating` | Feedback measure (FR-10) | The user, admins; organiser sees count and average only | Cascade |
| `comment` (optional) | Feedback (FR-10) | The user, admins; organiser sees it only if `consent_anonymous_use` is true, without the author | Cascade |
| `consent_anonymous_use` (default false) | Consent to share the comment anonymously | The user, admins | Cascade |

## During-event participation

| Table.field | Why the feature needs it | Who can read it | Retention / deletion |
|---|---|---|---|
| `event_questions.author_id`, `author_name`, `body` | Q&A (FR-17); author name copied at insert (D-12) | Registered attendees of that event (hidden questions only to their author), the event's organiser, admins | Cascade |
| `event_poll_votes.user_id`, `option_id` | One vote per user per poll | The user only; others see totals via `poll_results()` | Cascade |

## Groups

| Table.field | Why the feature needs it | Who can read it | Retention / deletion |
|---|---|---|---|
| `community_memberships.user_id`, `community_id`, `created_at` | Join and leave groups (FR-11); access to posts | The user, admins; everyone sees counts only via `community_member_counts()` | Cascade |
| `community_posts.author_id`, `author_name`, `body` | Group posts; author name copied at insert (D-12) | Members of that group (hidden posts only to their author), admins | Cascade |

## Notifications (`notifications`)

| Field | Why the feature needs it | Who can read it | Retention / deletion |
|---|---|---|---|
| `user_id`, `kind`, `event_id`, `title`, `body`, `due_at`, `read_at` | In-app reminders and updates (FR-09, D-13) | The user only | Cascade. The user can also delete single notifications |

## Reports (`reports`)

| Field | Why the feature needs it | Who can read it | Retention / deletion |
|---|---|---|---|
| `reporter_id` | Who reported, to stop abuse of reporting | The reporter, admins | Set to null on account deletion; the report stays |
| `target_type`, `target_id`, `reason` | Moderation queue (FR-15, TC-13) | The reporter, admins | Kept after the reporter's account is deleted (the reason text stays) |
| `resolved_by`, `resolved_at` | Accountability for moderation | The reporter, admins | `resolved_by` set to null when that account is deleted |

## Audit log (`audit_log`)

| Field | Why the feature needs it | Who can read it | Retention / deletion |
|---|---|---|---|
| `actor_id` | Who made a governed change (FR-14) | Super admin only | Set to null on account deletion; the row stays |
| `target_id`, `details` | What changed. For role changes, `target_id` is the affected user's id and `details` holds the old and new role | Super admin only | Kept. No retention period is set yet (open item) |

## Browser storage (not sent to the server)

| Item | Why the feature needs it | Who can read it | Retention / deletion |
|---|---|---|---|
| Onboarding choices (`situation`, `municipalityId`, `stage`) in localStorage | Guest journey without an account (FR-01, FR-02) | Only that browser | Until the user clears site data; copied into the profile on sign-in if the profile is empty |
| UI options (`lang`, text size, line spacing, contrast, reduced motion) in localStorage | Reading preferences (FR-19, FR-20) | Only that browser | Until the user clears site data |
| Supabase session token | Keeps the user signed in | Only that browser | Removed on sign-out |

## Open items

- `delete_my_account()` deleting an organisation owner also deletes their events and every attendee's data for those events. Confirm this is intended, or transfer or archive events first.
- `audit_log` and `reports` have no retention period.
- TC-16 must run `delete_my_account()` against the hosted project to confirm the cascade.

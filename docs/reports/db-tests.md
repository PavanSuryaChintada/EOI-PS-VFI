# Database test report

- Date: 2026-12-11
- Command: `npm run db:test -- --report` (plain run: `npm run db:test`)
- Target: hosted Supabase database (`SUPABASE_DB_URL`). Every test file runs in one transaction that is rolled back;
  pgTAP is created inside that transaction. The concurrency test commits `zz-test-*` fixtures and deletes them in a `finally` block.
- Totals: **938 passed, 0 failed, 0 skipped**, 0 file errors, 9 files.

## Per file

| File | Result | Passed | Failed | Skipped |
|---|---|---|---|---|
| 010_rls_matrix.sql | pass | 757 | 0 | 0 |
| 020_rls_named.sql | pass | 28 | 0 | 0 |
| 030_checklist_info.sql | pass | 10 | 0 | 0 |
| 040_events_registration.sql | pass | 41 | 0 | 0 |
| 050_review_networking.sql | pass | 38 | 0 | 0 |
| 060_moderation_governance.sql | pass | 40 | 0 | 0 |
| 070_personal_data.sql | pass | 17 | 0 | 0 |
| 080_prohibited_fields.sql | pass | 2 | 0 | 0 |
| concurrency (scripts/db-concurrency-test.mjs) | pass | 5 | 0 | 0 |

## RLS matrix (as verified)

Actors: `anon` = no session (also the guest); `user_own` = the user who owns the row; `user_other` = another signed-in user;
`organiser` = owner of the approved organisation that runs the event (a plain organiser for non-event tables);
`admin`; `super_admin`. "allow" = the statement succeeds and touches the target row; "deny" = permission error,
RLS violation, or zero rows visible/affected. Each cell is one pgTAP assertion in `supabase/tests/010_rls_matrix.sql`.

| Table | Operation | anon | user_own | user_other | organiser | admin | super_admin |
|---|---|---|---|---|---|---|---|
| app_settings | select | allow | allow | allow | allow | allow | allow |
| app_settings | insert | deny | deny | deny | deny | deny | deny |
| app_settings | update | deny | deny | deny | deny | deny | allow |
| app_settings | delete | deny | deny | deny | deny | deny | deny |
| audit_log | select | deny | deny | deny | deny | deny | allow |
| audit_log | insert | deny | deny | deny | deny | deny | deny |
| audit_log | update | deny | deny | deny | deny | deny | deny |
| audit_log | delete | deny | deny | deny | deny | deny | deny |
| checklist_rules | select | allow | allow | allow | allow | allow | allow |
| checklist_rules | insert | deny | deny | deny | deny | allow | allow |
| checklist_rules | update | deny | deny | deny | deny | allow | allow |
| checklist_rules | delete | deny | deny | deny | deny | allow | allow |
| checklist_tasks | select | allow | allow | allow | allow | allow | allow |
| checklist_tasks | insert | deny | deny | deny | deny | allow | allow |
| checklist_tasks | update | deny | deny | deny | deny | allow | allow |
| checklist_tasks | delete | deny | deny | deny | deny | allow | allow |
| communities | select | allow | allow | allow | allow | allow | allow |
| communities | insert | deny | deny | deny | deny | allow | allow |
| communities | update | deny | deny | deny | deny | allow | allow |
| communities | delete | deny | deny | deny | deny | allow | allow |
| community_memberships | select | deny | allow | deny | deny | deny | deny |
| community_memberships | insert | deny | allow | deny | deny | deny | deny |
| community_memberships | update | deny | deny | deny | deny | deny | deny |
| community_memberships | delete | deny | allow | deny | deny | deny | deny |
| community_posts | select | deny | allow | deny | deny | allow | allow |
| community_posts | insert | deny | allow | deny | deny | deny | deny |
| community_posts | update | deny | deny | deny | deny | deny | deny |
| community_posts | delete | deny | allow | deny | deny | allow | allow |
| event_checkin_codes | select | deny | deny | deny | allow | allow | allow |
| event_checkin_codes | insert | deny | deny | deny | deny | deny | deny |
| event_checkin_codes | update | deny | deny | deny | deny | deny | deny |
| event_checkin_codes | delete | deny | deny | deny | deny | deny | deny |
| event_feedback | select | deny | allow | deny | deny | deny | deny |
| event_feedback | insert | deny | allow | deny | deny | deny | deny |
| event_feedback | update | deny | deny | deny | deny | deny | deny |
| event_feedback | delete | deny | deny | deny | deny | deny | deny |
| event_poll_options | select | deny | allow | deny | allow | allow | allow |
| event_poll_options | insert | deny | deny | deny | allow | allow | allow |
| event_poll_options | update | deny | deny | deny | allow | allow | allow |
| event_poll_options | delete | deny | deny | deny | allow | allow | allow |
| event_poll_votes | select | deny | allow | deny | deny | deny | deny |
| event_poll_votes | insert | deny | allow | deny | deny | deny | deny |
| event_poll_votes | update | deny | deny | deny | deny | deny | deny |
| event_poll_votes | delete | deny | deny | deny | deny | deny | deny |
| event_polls | select | deny | allow | deny | allow | allow | allow |
| event_polls | insert | deny | deny | deny | allow | allow | allow |
| event_polls | update | deny | deny | deny | allow | allow | allow |
| event_polls | delete | deny | deny | deny | allow | allow | allow |
| event_questions | select | deny | allow | deny | allow | allow | allow |
| event_questions | insert | deny | allow | deny | deny | deny | deny |
| event_questions | update | deny | deny | deny | deny | deny | deny |
| event_questions | delete | deny | allow | deny | deny | allow | allow |
| event_registrations | select | deny | allow | deny | allow | deny | deny |
| event_registrations | insert | deny | deny | deny | deny | deny | deny |
| event_registrations | update | deny | deny | deny | deny | deny | deny |
| event_registrations | delete | deny | deny | deny | deny | deny | deny |
| event_resources | select | allow | allow | allow | allow | allow | allow |
| event_resources | insert | deny | deny | deny | allow | allow | allow |
| event_resources | update | deny | deny | deny | allow | allow | allow |
| event_resources | delete | deny | deny | deny | allow | allow | allow |
| event_updates | select | allow | allow | allow | allow | allow | allow |
| event_updates | insert | deny | deny | deny | allow | allow | allow |
| event_updates | update | deny | deny | deny | deny | deny | deny |
| event_updates | delete | deny | deny | deny | allow | allow | allow |
| events | select | allow | allow | allow | allow | allow | allow |
| events | insert | deny | deny | deny | allow | deny | deny |
| events | update | deny | deny | deny | allow | deny | deny |
| events | delete | deny | deny | deny | deny | allow | allow |
| info_areas | select | allow | allow | allow | allow | allow | allow |
| info_areas | insert | deny | deny | deny | deny | allow | allow |
| info_areas | update | deny | deny | deny | deny | allow | allow |
| info_areas | delete | deny | deny | deny | deny | allow | allow |
| info_item_sources | select | allow | allow | allow | allow | allow | allow |
| info_item_sources | insert | deny | deny | deny | deny | allow | allow |
| info_item_sources | update | deny | deny | deny | deny | allow | allow |
| info_item_sources | delete | deny | deny | deny | deny | allow | allow |
| info_items | select | allow | allow | allow | allow | allow | allow |
| info_items | insert | deny | deny | deny | deny | allow | allow |
| info_items | update | deny | deny | deny | deny | allow | allow |
| info_items | delete | deny | deny | deny | deny | allow | allow |
| info_sources | select | allow | allow | allow | allow | allow | allow |
| info_sources | insert | deny | deny | deny | deny | allow | allow |
| info_sources | update | deny | deny | deny | deny | allow | allow |
| info_sources | delete | deny | deny | deny | deny | allow | allow |
| municipalities | select | allow | allow | allow | allow | allow | allow |
| municipalities | insert | deny | deny | deny | deny | allow | allow |
| municipalities | update | deny | deny | deny | deny | allow | allow |
| municipalities | delete | deny | deny | deny | deny | allow | allow |
| notifications | select | deny | allow | deny | deny | deny | deny |
| notifications | insert | deny | deny | deny | deny | deny | deny |
| notifications | update | deny | allow | deny | deny | deny | deny |
| notifications | delete | deny | allow | deny | deny | deny | deny |
| organisers | select | allow | allow | allow | allow | allow | allow |
| organisers | insert | deny | allow | deny | deny | deny | deny |
| organisers | update | deny | deny | deny | allow | deny | deny |
| organisers | delete | deny | deny | deny | deny | allow | allow |
| profiles | select | deny | allow | deny | deny | deny | deny |
| profiles | insert | deny | deny | deny | deny | deny | deny |
| profiles | update | deny | allow | deny | deny | deny | deny |
| profiles | delete | deny | deny | deny | deny | deny | deny |
| reports | select | deny | allow | deny | deny | allow | allow |
| reports | insert | deny | allow | allow | allow | allow | allow |
| reports | update | deny | deny | deny | deny | deny | deny |
| reports | delete | deny | deny | deny | deny | deny | deny |
| saved_items | select | deny | allow | deny | deny | deny | deny |
| saved_items | insert | deny | allow | deny | deny | deny | deny |
| saved_items | update | deny | deny | deny | deny | deny | deny |
| saved_items | delete | deny | allow | deny | deny | deny | deny |
| user_checklist_tasks | select | deny | allow | deny | deny | deny | deny |
| user_checklist_tasks | insert | deny | allow | deny | deny | deny | deny |
| user_checklist_tasks | update | deny | deny | deny | deny | deny | deny |
| user_checklist_tasks | delete | deny | allow | deny | deny | deny | deny |

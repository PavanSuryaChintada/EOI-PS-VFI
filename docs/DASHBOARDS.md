# Dashboards and role workspaces — build spec

Owner request (11 Dec): every role gets a professional, easy-to-read, information-rich workspace with charts. All numbers are aggregates; no personal rows are shown to administrators. Charts use `src/shared/charts.tsx` (`ColumnChart`, `BarList`, `Funnel`): one axis, labels in text colours, a tooltip on every mark and a "Show data table" alternative. KPI tiles use `.stat-grid` (big navy number, label, one-line explanation). Every dashboard states "Includes synthetic demo activity (120 fictional users)" under the title. Topic data uses topic colours from `src/shared/topics.ts`.

Backend functions (all verified on the live database):
- `admin_analytics(p_weeks)` → `weekly[{week, signups, tasks_done, registrations, checkins}]`, `by_situation`, `by_stage`, `by_language`, `tasks_by_area`, `events_by_category[{key, events, registrations}]`, `rating_distribution[{rating, count}]`, `funnel{users, onboarded, with_progress, registered, attended, gave_feedback}`, `top_saved[{slug, area_id, title, count}]`, `top_events[{id, title, registered, capacity, starts_at}]`. Admin + super admin.
- `platform_metrics()` → totals incl. `median_minutes_to_first_task`, attendance, repeat attendees, queues (`events_pending`, `organisers_pending`, `reports_open`, `sources_stale`).
- `content_metrics()` → `sources_total`, `sources_stale`, `stale_after_days`, `freshness[{key: 0-30|31-60|61-90|90+, count}]`, `items_by_area[{key, published, unpublished}]`, `items_by_kind`, `tasks_total`, `rules_total`, `reports_open_info`, `saves_total`. Content admin, admin, super admin.
- `system_overview(p_days)` → `roles[{key, count}]`, `invitations{open, accepted, expired, revoked}`, `reports`, `organisers`, `events` (by status), `audit_daily[{day, count}]`, `audit_by_table`. Super admin.
- Invitations: `invite_role(p_email, p_role, p_note)` (super admin: any role; admin: organiser or content_admin) → row with `token`; `revoke_invitation(p_invitation)`; table `role_invitations` readable by admins; `invitation_preview(p_token)` (public); `accept_invitation(p_token)` (signed in, matching email). Landing page `/invite/:token` exists (lead).
- `organiser_stats()`, `event_feedback_summary(p_event)` for organisers.

## Administrator — `/admin` "Impact dashboard"
1. Title band + period control (4 / 12 / 26 weeks; default 12) feeding `admin_analytics`.
2. KPI row (6 tiles, each tagged with the brief measure it answers): people onboarded (of users, %), checklist tasks completed, median time to first completed task (hours; "proxy for time to reliable information"), registrations, attendance rate for past events (checked in ÷ registered), average feedback rating (of 5) with response count; plus repeat attendees.
3. "Needs attention" bar: pending events, pending organisers, open reports, stale sources — each a link with its count.
4. "Activity over time": four small-multiple `ColumnChart`s (sign-ups, tasks completed, registrations, check-ins per week; week labels "1 Dec").
5. "Engagement funnel": `Funnel` users → onboarded → with checklist progress → registered for an event → attended → gave feedback (share of first stage and of previous stage).
6. "Who uses the platform": `BarList` by situation, by arrival stage, by preferred language (with % share; translated labels).
7. "What people work on": `BarList` completed tasks by topic (topic colours, topic names) + "Most saved guides" list linking to the guide.
8. "Events": `BarList` registrations by category; "Most popular events" table (title, date, registered of capacity with a thin bar); `BarList` rating distribution 5→1.
9. Sub-navigation on every admin page: Dashboard · Events (pending count) · Organisers (pending count) · Information · Reports (open count) · Invitations.

## Content administrator — `/admin` (role `content_admin`) "Content dashboard"
KPI row: sources, sources older than the stale threshold, published guides, checklist tasks and rules, open reports about information. `BarList` source freshness (0–30, 31–60, 61–90, 90+ days). `BarList` guides per topic (topic colours; unpublished count in the label). "Check next" list: the 5 sources with the oldest check date, each with "Mark as checked today". Sub-navigation: Dashboard · Information. Content admins never see event approvals, organisers, reports or users.

## Super admin — `/super` "Platform governance"
KPI row: users, users by role (`BarList`), open invitations, audit events in the last 14 days. `ColumnChart` audit events per day; `BarList` changes by area (audit_by_table, readable names). Moderation and review status (`BarList`s for reports, organisers, events by status). Users table (search, role change with confirmation; own row read-only). Invitations panel: form (email, role, optional note) → creates the invitation → shows the link, "Copy link" and "Open email draft" (`mailto:` with a prefilled subject and body in the inviter's language: role, link, expiry, "sign in with this email address"); list of invitations with status badges (open, accepted, expired, revoked) and Revoke. Links: Audit log · Settings · Impact dashboard. Administrators get the same invitations panel at `/admin/organisers` (organiser and content admin only).

## Organiser — `/organiser` "Organiser dashboard"
KPI row: upcoming events, registrations, attendance rate for past events, average rating. `BarList` registrations of capacity per upcoming event; `BarList` check-ins per past event; feedback summary (responses, average, consented comments). Events table with status badges and review notes. Primary: Create event.

## Newcomer — `/checklist` and `/my-events`
Checklist: progress bar and "X of Y done", next three open tasks, topic groups in topic colours, welcome events near you. My events: reminders, upcoming, past with feedback and certificate.

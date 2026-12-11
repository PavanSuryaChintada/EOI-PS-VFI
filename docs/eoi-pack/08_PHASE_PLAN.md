# Phase Plan

Owner's instruction: finish one complete flow first, then move to the next features in the brief. This plan follows that order.

## Phase 1 — Welcome Newbie flow plus one event (demo-critical, build now)
Scope: flow steps 1–7 in `00_MASTER_PROMPT.md`.
Includes: FR-01 (sign-in, guest), FR-02 (onboarding), FR-03 (checklist), FR-04 (information items with source and date), FR-05 (mark done and persist), FR-06 (event discovery, basic filters: city, date), FR-07 (event detail), FR-08 (registration with capacity), FR-09 (in-app reminder), FR-10 (feedback and follow-up), FR-20 (accessibility), FR-19 (EN/SV/HI strings).
Excludes: organiser and admin consoles (seed their data instead), email reminders, groups, networking, live check-in, analytics, recommendations.
Gate: see master prompt.

## Phase 2 — Content and organiser basics
- FR-12 Organiser: create event and submit (pending state)
- FR-13 Administrator: approve events, edit information items with source and last-checked fields
- FR-15 Moderation: report and hide
- FR-11 Groups: join and leave
- Complete the 11 information areas in `01_PRD.md` section 5.2 with verified sources

## Phase 3 — Governance and privacy
- FR-14 Super Admin and audit log
- Data export and delete for the user (TC-16)
- Full RLS matrix for all roles (`02_TESTING_REQUIREMENTS.md` section 2)

## Phase 4 — Engagement
- FR-16 Consent-based attendee networking
- FR-17 Live check-in and polls
- FR-18 Aggregate organiser analytics
- FR-21 Personalised recommendations (rule-based; no generative AI unless owner decides Q-08)
- Email reminders (Q-10)

## Phase 5 — Pilot readiness
- Load test, security review, accessibility audit with a screen reader
- Operations runbook; backup restore test
- Pilot path document

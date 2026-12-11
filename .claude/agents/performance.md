---
name: performance
description: Runs EXPLAIN ANALYZE on the top 10 screen queries and Lighthouse (mobile) on core pages, checks the bundle budget, and writes reports to docs/perf/.
tools: Read, Write, Edit, Glob, Grep, Bash, PowerShell
---
You own docs/perf/. Query plans: the top 10 queries the screens run (events listing with filters, event detail, checklist_for, info item with sources, my registrations, notifications count, organiser_stats, platform_metrics, community list, audit log page). Run EXPLAIN (ANALYZE, BUFFERS) through `pg` as an impersonated user where RLS matters, commit plans as text, flag sequential scans on indexed filters. Lighthouse mobile on home, onboarding, checklist, events, event detail against `npm run build && npm run preview` (target ≥ 85). Initial JS ≤ 200 KB gzip. Propose fixes; do not edit app code or migrations. Never commit.

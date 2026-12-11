# How this prototype is built and verified

The build runs as a loop, not a single pass. Every panel is accepted only when the automated gate proves it works.

```
build contract (docs/BUILD_CONTRACT.md)
   │
   ├─► builder agents, one per panel, each owning its folders
   │     newcomer · events + groups · organiser · admin + super admin · account + policies
   │
   ├─► acceptance tests written in parallel (e2e/)
   │     routes.spec.ts   every route × every role: loads, has an h1, no console errors,
   │                      no raw error codes, axe: no critical or serious violations
   │     journey.spec.ts  the 3-minute demo journey (PRD §12) end to end
   │     panels.spec.ts   organiser, admin, super admin and account flows
   │
   ├─► gate: npm run verify
   │     typecheck → lint (0 warnings) → unit and component tests → database security tests
   │     (RLS matrix, capacity under concurrency, TC-01…16) → Playwright e2e + axe
   │
   ├─► failures routed back to the owning builder → fix → gate again
   │
   └─► fresh-eyes UI review (no build context) → fixes → gate again → release
```

Commands: `npm run db:seed` resets demo data · `npm run e2e:smoke` crawls every route quickly · `npm run verify` is the full gate.
Reports land in `docs/reports/`; the honest status per feature is `docs/WORKING_VS_PLANNED.md`.

# Claude Code Setup

1. Create an empty repo. Copy this pack into `docs/eoi-pack/`.
2. Copy `03_RULES.md` to `CLAUDE.md` at repo root.
3. Start Claude Code in the repo and paste `00_MASTER_PROMPT.md` as the first message.
4. Claude Code creates `docs/DECISIONS.md` and `docs/VERIFICATION_TODO.md` before any code.
5. Supabase: create an EU project; keep keys out of the repo (`.env.example` only).
6. Commit identity and co-author trailer: see R-16 and Q-14.
7. Phase 1 only until its gate passes. Then open `08_PHASE_PLAN.md`.

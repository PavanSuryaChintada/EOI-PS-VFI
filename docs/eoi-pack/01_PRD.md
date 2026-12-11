# Product Requirements Document — Welcome Newbie & Community Connect

Source: Young InnoHack 2026, Embassy of India (Sweden) Innovation Challenge brief, draft for organiser review, 10–12 Dec 2026. Where this PRD goes beyond the brief, the item is marked **[PROPOSED]** and listed in `04_OPEN_QUESTIONS.md`.

## 1. Problem
Newcomers to Sweden must navigate fragmented administrative, education, employment and everyday processes across government, municipal, university and community websites. Relevant cultural, professional and social events are hard to find, and connections are lost after events end.

**Problem question (verbatim intent):** How can we create a trusted, accessible one-stop digital platform that helps newcomers settle in Sweden and become active members of the community?

## 2. Goals and success measures
Impact measures named in the brief: checklist completion, time to find reliable information, event registrations and attendance, repeat engagement, user feedback. **[PROPOSED]** Instrument each as a dashboard metric; targets are set by the owner (Q-11).

## 3. Scope
### In scope (Modules)
- **Module A — Welcome Newbie:** step-by-step newcomer journey from pre-arrival to settling in; personalised checklist; verified information; links to correct services.
- **Module B — Community & Event Connect:** discover, prepare for, participate in, and follow up on events; join communities; continue engagement.
- **One integrated user journey** linking A and B (brief §08).

### Out of scope for the prototype (brief §09)
- Collecting personnummer, passports, or immigration documents
- Live government system integrations (no login to Skatteverket, Migrationsverket, etc.)
- Real payments **[PROPOSED]** (paid events shown as external link only — Q-09)
- Eligibility determination or legal advice

## 4. Users and roles
Brief §03: primary users are newcomers (international students, researchers, working professionals, job seekers, accompanying partners, families with children, other newcomers). Secondary: community organisations, universities, event organisers.

| Role | Purpose | Key capabilities |
|---|---|---|
| Guest | Browse without account | View public info & public events; cannot save, register, or join groups |
| Registered User (Newcomer) | Core user | Profile, situation selection, checklist, saved info, event registration, groups, feedback |
| Organiser | Event owner (uni, employer, community) | Create/submit events, manage registrations, send updates, collect feedback, view participation trends (aggregate only) |
| Administrator | Operates content and moderation | Approve organisers and events, moderate groups/comments, manage information items and source checks |
| Super Admin | Platform owner | Manage administrators, roles, global settings, audit log access |

**[PROPOSED]** Role names and split between Admin and Super Admin to be confirmed (Q-06).

## 5. Module A — Welcome Newbie
### 5.1 Personalisation (brief §03, §05)
- User selects: **situation** (e.g. student, researcher, working professional, job seeker, accompanying partner, family with children, other), **location** (municipality; Västerås as the demo city), **stage** (pre-arrival / recently arrived / settled).
- System shows **only relevant** actions and official sources for that combination.
- Example that must work end-to-end (brief §05): "family with children" + "recently arrived" in Västerås → tailored checklist, official links, school admission contacts, relevant welcome events.

### 5.2 Information areas (brief §04) — each must exist as a topic
1. Before arrival — visa/residence permit info, relocation checklist, documents, accommodation search, university/employer onboarding
2. Population registration — Skatteverket guidance on moving to Sweden, population registration, personnummer, coordination number, ID card (where applicable). *Information only; no collection of the number itself.*
3. Housing & everyday setup — housing options, rental precautions, utilities, internet, mobile SIM, public transport
4. Banking & digital identity — bank account information, BankID guidance, payment options, alternatives
5. Healthcare & safety — healthcare access, 1177, local clinics, emergency contacts, insurance guidance
6. Children & school admissions — municipal preschool and school admissions, school choice, international schools, application contacts, family support
7. Higher education — university admissions, deadlines, programme search, scholarships, student support, recognition of qualifications (Universityadmissions.se named in brief)
8. Jobs & career — job portals, CV guidance, work info, networking, internships, professional development
9. Language & integration — Swedish learning, SFI eligibility info, libraries, integration activities
10. Family & public services — childcare, parental support, social insurance, taxation, municipal services
11. Community & embassy resources — consular service info, local associations, cultural groups, student networks, newcomer support contacts

### 5.3 Trust and sourcing (brief §05, §09)
- Every information item has: source name, publisher, direct URL, **last-checked date**, and a visible label distinguishing **Official** from **Community**.
- The platform states it does not promise eligibility and does not replace official advice.
- Authoritative sources named in the brief: Skatteverket, Migrationsverket, municipalities, 1177, Universityadmissions.se.
- Content is maintained by Administrators; a stale-check flag appears when `last_checked` exceeds a threshold **[PROPOSED: 90 days; Q-12]**.

### 5.4 Checklist behaviour
- Users can mark tasks complete, save information, and return later (brief §05).
- Progress persists per user and survives sign-out/sign-in.

## 6. Module B — Community & Event Connect
### 6.1 Event lifecycle (brief §06)
| Stage | Requirements |
|---|---|
| Discovery | Search by city, date, category, language, audience, format (online / on-site), accessibility. Show organiser and verified details. |
| Pre-event | Calendar, registration, reminders, agenda, location, directions, preparation materials, optional networking with consenting attendees |
| During | Check-in, programme updates, speaker/session info, Q&A, polls, networking, activity participation |
| Post-event | Feedback; photos/recordings only with consent; presentations; resources; certificates where applicable; follow-up opportunities |
| Ongoing | Join groups; discover future events; reconnect with consenting attendees; personalised recommendations |
| Organiser tools | Create/submit events; manage registrations; send updates; collect feedback; participation trends (aggregate) |

### 6.2 Event types (brief §07)
Welcome/orientation; cultural celebrations and festivals; embassy and community programmes; university activities; career fairs and networking; innovation workshops and hackathons; family, sports, wellbeing; volunteering; language cafés.

### 6.3 Networking and privacy
- Networking is **consent-based**: opt-in per event and per profile.
- Attendee-to-attendee contact only after mutual opt-in or organiser-enabled chat.
- Moderation: report, hide, and remove for groups, comments, and event Q&A.

## 7. Responsible design (brief §09) — hard requirements
- Plain language; accessible navigation; optional multilingual support.
- Show sources, last-updated dates, organiser identities.
- Clearly distinguish official vs community content.
- Minimal data collection. Profile fields limited to what a feature needs; each field documented in `docs/DATA_MINIMISATION.md`.
- **Prohibited data:** personnummer, passport numbers, immigration documents. Enforced by schema review and a test (see `02_TESTING_REQUIREMENTS.md`).
- Synthetic data for demonstrations.
- AI is optional. If used, responses are grounded in the verified information base, show sources, and display uncertainty. **[PROPOSED]** Default: no generative AI in the prototype; search and rule-based personalisation only (Q-08).

## 8. Functional requirements (prioritised for a one-day build)
Priority: P0 = must work in demo; P1 = should; P2 = planned.

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Sign up / sign in; guest journey without account | P0 |
| FR-02 | Onboarding: situation, location, stage | P0 |
| FR-03 | Personalised checklist from rules keyed on situation × stage × location | P0 |
| FR-04 | Information article view with source, publisher, last-checked date, Official/Community label | P0 |
| FR-05 | Mark checklist tasks done; save items; persist | P0 |
| FR-06 | Event discovery with filters (city, date, category, language, format, accessibility) | P0 |
| FR-07 | Event detail: organiser, verified badge, agenda, location, format | P0 |
| FR-08 | Register for event; capacity check; confirmation | P0 |
| FR-09 | Reminders (in-app; email **[PROPOSED]** Q-10) | P0 |
| FR-10 | Post-event feedback and follow-up resources | P0 |
| FR-11 | Join/leave community groups | P1 |
| FR-12 | Organiser: create event, submit for approval, see registrations | P0 |
| FR-13 | Administrator: approve organisers/events; edit information items; set last-checked | P0 |
| FR-14 | Super Admin: manage admins; view audit log | P1 |
| FR-15 | Moderation: report content; hide/remove | P1 |
| FR-16 | Consent-based attendee networking | P2 |
| FR-17 | Live check-in and polls during events | P2 |
| FR-18 | Aggregate organiser analytics | P1 |
| FR-19 | Multilingual UI (languages per Q-05) | P1 |
| FR-20 | Accessibility: keyboard, screen reader, contrast, reduced motion | P0 |
| FR-21 | Personalised event recommendations | P2 |

## 9. Non-functional requirements
- **Performance:** core pages load fast on slow mobile networks. Target: LCP ≤ 2.5 s on mid-range mobile over 4G profile **[PROPOSED]**; list/search queries p95 ≤ 300 ms at demo data volume.
- **Security:** RLS on all tables; server-side authorisation; secrets not in client bundle; OWASP ASVS L2 target **[PROPOSED]**.
- **Privacy:** GDPR-aligned (Sweden/EU users). Data residency region to be confirmed (Q-03). Right to export and delete own data.
- **Availability:** stateless frontend; Supabase-managed DB backups; documented restore test.
- **Observability:** structured logs; error tracking; basic usage metrics for FR-level success measures.
- **Accessibility:** WCAG 2.2 AA.

## 10. Architecture (proposed; see `docs/ARCHITECTURE.md`)
- React + TS SPA (Vite), Zustand for UI state, Supabase JS client for data/auth.
- Supabase Postgres as system of record; RLS policies per role; SQL functions/Edge Functions for transactional actions (registration with capacity, role changes).
- No cache layer in Phase 1 (Redis deferred by owner decision). Add caching only after measurement shows it is needed.
- Storage buckets for event images with signed URLs; consent flags checked before any photo is shown.

## 11. Data model (initial; normalise per rules R-05)
Core entities: `profiles`, `user_situations`, `municipalities`, `info_items`, `info_sources`, `checklist_templates`, `checklist_rules`, `user_checklist_tasks`, `events`, `event_categories`, `event_formats`, `event_registrations`, `event_feedback`, `event_resources`, `organisers`, `communities`, `community_memberships`, `reports`, `audit_log`.
Explicit non-entities (must not exist): personnummer, passport number, immigration document fields.

## 12. Demo script (must be rehearsed, 3 minutes, brief §14)
1. Guest lands → selects "Family with children", "Recently arrived", "Västerås".
2. Checklist appears; open "Children & school admissions" → official link, source, last-checked date.
3. Mark one task done.
4. Discover a welcome session in Västerås → register → reminder shown.
5. Post-event: feedback submitted; follow-up resource and community group suggested.
6. Show RLS: a second user cannot see the first user's checklist (live query demo).

## 13. Acceptance criteria (summary)
- All P0 items pass automated tests (see `02_TESTING_REQUIREMENTS.md`).
- Demo script runs end-to-end on a clean environment seeded from synthetic data.
- Each module has at least one working feature (brief §11).
- `WORKING_VS_PLANNED.md` is accurate against the running build.

## 14. Milestones (brief §10 — times in CET, per the brief)
- **11 Dec, before 18:00 CET:** NABC draft + technical validation (target user, evidence, approach, architecture, progress, blockers, mentor support needed).
- **12 Dec, 13:30–14:00:** updated NABC, prototype or mock-up, pitch deck, remaining limitations, pilot path.
- **12 Dec, 14:34–14:44:** Embassy of India challenge slot (3-minute pitch incl. demo; jury Q&A separate).

## 15. Jury alignment (brief §12)
| Criterion | Points | Where addressed |
|---|---|---|
| Need — problem understanding | 15 | Pitch slide 1; PRD §1 |
| Approach — innovation & solution | 20 | Demo; PRD §5–6 |
| Benefits — value & impact | 15 | Success measures PRD §2 |
| Competition — differentiation | 10 | Pitch slide 4 |
| Prototype & technical feasibility | 10 | Architecture; tests; perf report |
| Embassy challenge-specific | 20 | Newcomer relevance (5), community lifecycle (5), inclusion & usability (5), scalability (5) |
| Presentation & Q&A | 10 | Pitch rehearsal |

## 16. Pitch constraints (brief §13–14)
Maximum 4 slides, NABC order, about half the 3 minutes on the live demo. Keep a screenshot/recording backup.

## 17. Risks
- Scope: one day is not enough for the full brief. Mitigation: P0-only build, then P1.
- Information accuracy: government rules change. Mitigation: source + last-checked; no eligibility promises.
- Privacy misstep: mitigation via prohibited-field tests.
- Demo failure: mitigation via recorded backup and seeded environment.

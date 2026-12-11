# NABC draft: Welcome Newbie & Community Connect

Young InnoHack 2026, Embassy of India (Sweden) challenge. Team: [[STATUS]]. 11 Dec 2026. Prototype on synthetic data; no embassy endorsement or pilot is implied.

## Need

**Target user.** A newcomer in their first months in a Swedish municipality. Demo persona, from the brief: a parent recently arrived in Västerås with children. Also students, researchers, professionals, job seekers and partners.

**Problem.** The information exists, but it is spread across agencies, the municipality, universities and community groups. No single place says which steps apply to you, or in what order. Events are listed in many places, and contacts made at an event can be lost once it ends.

**Evidence.**

- Statistics Sweden, 2025: 89,434 registered immigrations to Sweden; 5,021 by people born in India, the third-largest country of birth after Sweden and Ukraine. In Västerås, India was the largest country of birth after Sweden: 104 of 1,246. [Source: SCB, table updated 24 Mar 2026](https://www.statistikdatabasen.scb.se/pxweb/en/ssd/START__BE__BE0101__BE0101J/ImmiCKM/).
- Desk review, 11 Dec 2026: informationsverige.se offers orientation in 11 languages; the pages we checked had no personal checklist or event registration.
- Not done: interviews with newcomers. Hallway test with people outside the team: [[STATUS]].

## Approach

One mobile-first web app, two connected modules, one journey.

- **Welcome Newbie.** Guest or account. Three questions (situation, municipality, arrival stage) give a checklist built by rules in the database, across 11 information areas. Every item shows source, publisher, link, last-checked date and an Official or Community label, with a warning after 90 days. Tasks can be marked done and saved.
- **Community & Event Connect.** Filter events by city, date, category, language, format and accessibility; organisers carry a Verified label. The database checks capacity, so no seat is booked twice. Reminder 24 hours before, calendar file, one feedback per person, follow-up resources, a suggested group, opt-in networking. In progress: check-in and printable attendance certificates.
- **One journey.** The checklist includes a welcome session, which leads to local events; the follow-up leads to a community group.
- **Roles.** Guest, Newcomer, Organiser (events pending until approved), Administrator (approvals, content, moderation; in progress: impact dashboard), Super Admin (roles, audit log).
- **Trust.** No personnummer, passport or immigration documents (schema test). No eligibility promises. No generative AI: same answers, same checklist, every rule checkable. Data export and deletion. English, Svenska, हिन्दी; Reading options; WCAG 2.2 AA target.

## Benefits

- **Newcomers:** one ordered list instead of many sites, a checked date on every fact, and a way to meet people nearby and stay in touch.
- **Organisers and municipalities:** reach newcomers when they need help; registrations, reminders and feedback in one place. Official sites stay the authority; we link, never copy.
- **Measurable (proposed pilot target, not a result):** the right official page for a task in under 60 seconds from the checklist, against a web-search baseline. The impact dashboard tracks checklist completion, registrations, attendance, feedback and repeat engagement.

## Competition

| Alternative | Good at | Missing | Our difference |
|---|---|---|---|
| Government portals (informationsverige.se, agency and municipal sites) | Authoritative, multilingual | No personal plan across agencies; no events | Links to them, in order, with checked dates |
| Facebook and WhatsApp groups | Fast peer advice | Unchecked, hard to find again | Community content labelled, moderated, kept apart |
| Meetup, Eventbrite | Registration | Not linked to settling in | Events tied to the checklist and follow-up groups |

## Technical validation

```
Browser   React + TypeScript (Vite), EN / SV / HI
   |  Supabase JS client, HTTPS, session token
Supabase  Auth (guest, sign-in, roles)
          Postgres: Row Level Security on every table; SQL functions
          for checklist rules, capacity-checked registration, feedback
          Synthetic data; region ap-southeast-2 (pilot: eu-north-1)
   |  links only, no integration
Official  Skatteverket, Migrationsverket, 1177, Västerås, universityadmissions.se
```

The database, not the browser, enforces capacity, one feedback per event, and that no user can read another's data. No servers of our own.

**Progress as of 11 Dec, 18:00 CET** (working = runs in the demo build; planned = not yet).

| Area | Feature | Status |
|---|---|---|
| A | Guest journey, onboarding, rule-based checklist for the demo persona | [[STATUS]] |
| A | Item card: source, publisher, link, checked date, label, stale warning | [[STATUS]] |
| A | All 11 information areas seeded; mark done and save | [[STATUS]] |
| B | Event filters; detail with Verified organiser and agenda | [[STATUS]] |
| B | Registration with capacity check; 24-hour reminder; calendar file | [[STATUS]] |
| B | Feedback once per event; follow-up resources and group | [[STATUS]] |
| B | Check-in and printable attendance certificates | [[STATUS]] |
| B | Opt-in attendee networking; organiser updates | [[STATUS]] |
| Roles | Organiser console; admin approvals and moderation; audit log | [[STATUS]] |
| Roles | Impact dashboard for administrators | [[STATUS]] |
| Trust | RLS cross-user tests; prohibited-field test; export and deletion | [[STATUS]] |
| Access | Three languages; Reading options; axe check | [[STATUS]] |
| Demo | Hosted demo link | [[STATUS]] |

**Blockers and limitations.**

- Database in Sydney (ap-southeast-2), synthetic data; moves to Stockholm (eu-north-1) before real user data.
- Some government facts stay TODO-VERIFY until checked on the live pages.
- Build blockers at submission: [[STATUS]].

**Mentor support needed.** (1) Review of the 11 information areas for gaps and for wording that reads as an eligibility promise. (2) Advice on a pilot owner (municipal welcome service or university international office) and a data processing agreement. (3) Swedish and Hindi language review.

**Next step (proposed).** Eight-week pilot in Västerås with one content owner and two or three community groups: EU hosting, verified sources, reviewed translations, time-to-information test.

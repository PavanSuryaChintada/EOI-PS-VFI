# Deck outline: 4 slides, NABC order

Narration for each slide is in `PITCH_SCRIPT.md`. Style follows `docs/eoi-pack/05_UI_UX_DIRECTION.md`: white background, navy #1B2A4A titles, Source Sans 3 or Arial, ink #1F2328 body text. No logos, emblems, flags, stock photos, gradients or emoji. Screenshots are the only images. There is no title slide: the product and team name go in the Slide 1 footer.

## Slide 1: Need (30 s)

**Title:** Just arrived in Västerås. What comes first?

1. Answers are spread across agencies, municipality and community groups
2. No single place says which steps apply, or in what order
3. 2025: India-born people were the largest foreign-born group moving to Västerås (104 of 1,246)

Footer (small): Welcome Newbie & Community Connect · Team [[STATUS]] · Source: Statistics Sweden (SCB), Immigrations by region, country of birth and sex, 2025

Screenshot: none. The speaker is the focus.

## Slide 2: Approach (90 s, live demo)

**Title:** Three questions. One checklist. Local events.

1. Rules pick the steps that apply; each links to its official source
2. Find a welcome event, register, get a reminder, follow up
3. React + Supabase · row-level security · EN / SV / HI · no generative AI

Footer (small): Live demo · synthetic data

Screenshots: `screens/03-checklist.png` (left) and `screens/08-registered-reminder.png` (right). Show them for about 5 seconds, then switch to the live demo.

## Slide 3: Benefits (30 s)

**Title:** Less searching, more trust, lasting connections

1. One ordered list instead of many websites
2. Every fact shows its source and last-checked date
3. Pilot target: right official page in under 60 seconds

Footnote (small): A pilot target, not a result. The baseline is the same task done with a web search. The impact dashboard also tracks checklist completion, registrations, attendance, feedback and repeat use.

Screenshot: `screens/11-impact-dashboard.png`, captioned "Synthetic demo data", if the dashboard works ([[STATUS]]). Otherwise use `screens/04-info-item-school.png`.

## Slide 4: Competition (30 s)

**Title:** Official sources and community, in one place

1. Government portals: authoritative, but no personal plan or events
2. Facebook/WhatsApp groups, Meetup, Eventbrite: fast, but unchecked or generic
3. Next: eight-week pilot proposal in Västerås, EU-hosted

Footer (small): Prototype on synthetic data. No embassy endorsement or pilot is implied.

Screenshot: none.

## Screenshot list (`docs/pitch/screens/`)

Capture at 1280 × 800, browser zoom 125%, after re-seeding. Use synthetic data only. No real names, and nothing that looks like a personnummer. Files 01–10 are also the backup if the live demo fails.

| File | Screen |
|---|---|
| 01-home.png | Home page as a guest, with the emergency block visible |
| 02-onboarding-situation.png | Step 1 with "Family with children" selected |
| 03-checklist.png | Checklist with "Based on: Family with children · Västerås · Recently arrived" (Slide 2) |
| 04-info-item-school.png | School admissions item: Official label, publisher, last-checked date, link (Slide 3 fallback) |
| 05-task-done.png | Checklist after one task is marked done, progress updated |
| 06-events-vasteras.png | Event list filtered to Västerås |
| 07-event-detail.png | Welcome event: Verified organiser, agenda, seats left |
| 08-registered-reminder.png | "You are registered" banner, reminder line, Add to calendar (Slide 2) |
| 09-feedback-followup.png | Feedback submitted, follow-up resource and suggested group |
| 10-second-user.png | Second user's window: the first user's checklist is not visible |
| 11-impact-dashboard.png | Administrator impact dashboard on synthetic data (Slide 3, if it works) |
| 12-certificate.png | Printable attendance certificate (only for Q&A, if it works) |

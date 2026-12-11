# Pitch script: Welcome Newbie & Community Connect

Slot: 12 Dec 2026, 14:34–14:44 CET (shared Embassy of India slot). Strict 3 minutes including the demo. Jury Q&A is separate.
Slides: `DECK_OUTLINE.md`. Speaking pace is about 140 words a minute, so each 30-second slide has about 70 words.

## Before the slot (T-15 min)

1. Re-seed the demo database. Rehearsals use up the feedback (one per user per event), the registration and the ticked task.
2. Window A: the app home page, signed out, zoom 125%. Window B: signed in as the second synthetic user, on "My checklist".
3. Sign-in for the demo user: [[STATUS]]. If marking a task done or registering asks for sign-in, use the pre-created synthetic account with browser autofill. Never type a password on screen.
4. Check that the welcome event has seats left and that the seeded past event has no feedback from the demo user yet.
5. Notifications off. Screen share tested. Backup recording and screenshots open in a third tab.

## 0:00–0:30 · Slide 1, Need

> A parent arrives in Västerås with two children. She may need to register with Skatteverket, find a school place and a health centre, and meet people. The answers exist, but they are spread across agencies, the municipality and community groups. No single place tells her which steps apply, or in what order. And she is not unusual: in 2025, people born in India were the largest foreign-born group moving to Västerås, says Statistics Sweden.

## 0:30–2:00 · Slide 2, Approach (live demo)

> Welcome Newbie and Community Connect: three questions, one checklist, local events. Let me show you.

| Clock | Click path | Say |
|---|---|---|
| 0:35 | Switch to Window A. Home, as a guest. Click **Start my checklist**. | "No account needed to start." |
| 0:38 | Step 1 "Who are you?": **Family with children**, then **Continue**. Step 2 "Where will you live?": **Västerås**, then **Continue**. Step 3: **Recently arrived (under 3 months)**, then **Show my checklist**. | "Three questions. We never ask for a personal number or documents. It is a React web app on Supabase, with row-level security on every table, in English, Svenska and Hindi." |
| 0:50 | Checklist. Point to "Based on: Family with children · Västerås · Recently arrived". | "There is no generative AI. Rules in the database pick only the steps that apply, so the same answers always give the same list." |
| 0:57 | Open the **Children & school admissions** group, then the school admissions item. Point to the Official label, the publisher, "Last checked" and **Open official page**. | "Every item shows who published it, the direct link and when we last checked it. After 90 days it gets a warning, and community tips carry a different label." |
| 1:10 | Back to the checklist. Tick that task. The progress line updates. | "Mark it done. It is saved for next time." |
| 1:15 | Open the checklist task for the welcome session, or **Events** with Västerås selected. | "The checklist leads into local events. You can filter by date, language, format and accessibility." |
| 1:21 | Open the welcome event ([[STATUS]]: seeded event title). Point to the Verified organiser, agenda and seats left. | "An administrator verified this organiser." |
| 1:27 | Click **Register**. Show "You are registered", "Reminder set for 1 day before" and **Add to calendar**. | "Seats are counted inside the database, so the last seat cannot be booked twice. The reminder comes a day before." |
| 1:37 | **My events**, then the past event. "How was the event?": rate 4, then **Submit**. Show the follow-up card with a resource and a suggested group, then click **Join group**. | "After the event: one feedback per person, then follow-up material and a group, so the contact is not lost." |
| 1:50 | Optional, 10 s. Switch to Window B (second user). Show that the first user's checklist is not visible. | "A second user sees none of her data. The database enforces that, not the screen." |

Hard cut: if the clock passes 1:50 before the optional step, skip it and go to Slide 3.

## 2:00–2:30 · Slide 3, Benefits

> For the parent: one ordered list instead of many websites, the official page one tap away, and a date on every fact. Organisers reach newcomers when they need help. The benefit we will measure in a pilot is time to find the right official page. Our target is under 60 seconds, against a normal web search. A target, not a result. Administrators follow the brief's other measures on an impact dashboard.

## 2:30–3:00 · Slide 4, Competition

> Government portals such as informationsverige.se are authoritative. We link to them, and add a personal order and a checked date. Facebook and WhatsApp groups are fast, but the advice is unchecked; we label community content and keep it apart. Meetup and Eventbrite handle sign-ups, but not settling in. Our next step is an eight-week pilot proposal in Västerås, with EU hosting, verified sources and testing with newcomers. Thank you.

## Backup plan

If the app does not load within 5 seconds, or fails during the flow, say "Let me show you the recording" and play the backup recording ([[STATUS]]: file name and location) from the same step. If the recording fails too, step through `docs/pitch/screens/03`–`10`. Keep the same narration and do not debug live.

## Do not say

- That the Embassy of India endorses this, or that a pilot is agreed.
- That users told us anything. We have not interviewed newcomers yet.
- That the 60-second figure is a result. It is a pilot target.
- Any dashboard number as real. All demo data is synthetic.

## Likely jury questions

**1. How do you handle privacy and GDPR?**
We collect only what a feature needs and never ask for personnummer, passport or immigration documents; a schema test fails if such a field appears. Users can export and delete their data, and the prototype holds only synthetic data in a Sydney-hosted database that moves to Stockholm (eu-north-1) before any real user data.

**2. How does the information stay current?**
Every item stores its source link, publisher and last-checked date, and shows a warning if it has not been checked for 90 days. We link to the official page instead of copying its rules, so the official site stays the authority.

**3. How does this scale to other municipalities?**
Municipality is a field in the checklist rules, so a new city means adding its local sources, contacts and events as data, not new code. National steps, such as registering with Skatteverket, are shared by every city.

**4. Why no AI?**
People act on this information, so we chose rules that give the same answer every time and that an administrator can check line by line. AI could later help with search or translation, but only grounded in the verified items and showing its sources, as the brief asks.

**5. What does it cost to run?**
It runs on managed services, Supabase and a static web host, with no servers of our own; Supabase's paid plan starts at USD 25 a month (supabase.com/pricing, checked 11 Dec 2026). The larger cost in a pilot is a person who keeps content checked.

**6. Who maintains the content?**
In a pilot, a content owner such as a municipal welcome service or a university international office would update items and checked dates in the admin console, and verified organisers would manage their own events. We have not agreed this with anyone yet; finding that owner is the first pilot task.

**7. How accessible is it?**
We target WCAG 2.2 AA, with keyboard navigation, labelled forms, contrast-checked colours and a Reading options panel for text size, spacing, contrast and reduced motion. Automated axe checks: [[STATUS]]; a screen-reader test with real users is part of the pilot plan.

**8. How are organisers verified?**
An administrator approves each organiser before the Verified label appears, and every new event stays pending until an administrator approves it. Users can report content, which goes to a moderation queue.

# UI/UX Specification — Clear, Calm, Professional

Goal: anyone, including a newcomer with limited Swedish, a stressed parent, or someone using a phone with one hand, understands each screen in under ten seconds. Professional means restraint: clear hierarchy, plain words, trustworthy sources, no decoration.

## 1. Design rules (non-negotiable)
1. One purpose per screen. One primary button per screen.
2. Plain language. Maximum sentence length about 20 words. No jargon without a one-line explanation.
3. No decorative imagery, illustrations, gradients, glass effects, emoji used as icons, neon colours, or animated backgrounds.
4. Icons only with a text label, except universal ones (close, search, menu, language) which always carry an accessible name.
5. Every official fact shows where it came from and when it was checked.
6. Nothing is hidden behind hover. Everything works with touch, mouse, and keyboard.
7. Forms ask only what the feature needs. Never ask for personnummer, passport, or immigration documents.
8. Errors say what happened and what to do next, in the user's language.

## 2. Visual tokens
Colour (all text pairs at least 4.5:1 contrast):
- Ink (text): #1F2328 on Paper #FFFFFF
- Paper background: #FFFFFF; surface: #F6F7F9; border: #D9DEE5
- Primary (buttons, links, headings accent): Navy #1B2A4A; hover #142038; text on primary #FFFFFF
- Link: #1F5A99 (underlined)
- Focus ring: 3px solid #1F5A99 with 2px white offset
- Success: #1E6B3A on #E8F3EC; Warning: #7A4B00 on #FFF4DB; Error: #A11D1D on #FBE9E9
- Accent (sparingly, focus or small markers only): #E0B400
- Official badge: Navy outline; Community badge: Grey outline. Never colour alone; always text.

Typography:
- Family: Source Sans 3 (Latin, Swedish characters) with Noto Sans Devanagari for Hindi. Both self-hosted.
- Base 17px body (mobile 16px minimum), line height 1.55.
- Scale: H1 32/40, H2 24/32, H3 19/28, body 17/26, small 14/22.
- Max line length 70 characters. Left-aligned text only.
- Medium (500) for headings, Regular (400) for body, Semibold (600) for buttons.

Spacing and layout:
- 4px base scale: 4, 8, 12, 16, 24, 32, 48, 64.
- Content width 960px maximum. Desktop: 12 columns. Mobile: single column, 16px side padding.
- Touch targets at least 44 × 44px.
- Radius 6px for inputs and buttons; 8px for cards. Shadows: none, except a 1px border.

Motion: 150ms fades only. Respect "reduce motion" settings (no motion at all).

## 3. Components (the whole kit)
- Button: Primary (navy filled), Secondary (white with navy border), Text link. Maximum one primary per screen.
- Input: label above field, always visible; help text below; error text in red with an icon and text.
- Select and radio cards: for onboarding choices, large tappable cards with a title and one line of description.
- Checklist item: checkbox, title, one-line summary, "Source: publisher, checked DD Mon YYYY" line, optional "Open official page" link.
- Information card: title, plain summary, badge (Official or Community), source line, checked date, stale warning if older than threshold.
- Event card: date and time in local time, title, city, format (Online or On site), language, seats left, organiser name with Verified label.
- Banner (status): info, success, warning, error. Always text plus icon plus colour.
- Breadcrumbs on every page below the home page.
- Language switch: a segmented control in the header: English | Svenska | हिन्दी.
- Accessibility panel: one button "Reading options" opens a panel with text size (3 steps), line spacing (2 steps), high contrast, reduce motion. Settings persist per browser.

## 4. Information architecture
Top navigation (desktop and mobile):
- Home
- Start my checklist (or "My checklist" when signed in)
- Information (the 11 areas)
- Events
- My events (signed in)
- Account (signed in) or Sign in (guest)
- Right side: language switch, Reading options, Emergency (112 and 1177)

Audience split on the home page: "I am new in Sweden" | "I am visiting or browsing" | "I organise events".

Footer: Accessibility statement, Privacy, Terms, Sources and last-checked policy, Contact, "This platform does not replace official advice."

## 5. Phase 1 screens (wireframe text, then rules)

### 5.1 Home (guest)
- Title: "Settle in Sweden. Find help. Meet people."
- One sentence: "Official information, a personal checklist, and local events in one place."
- Primary button: "Start my checklist".
- Secondary link: "Browse events".
- Emergency block (always visible on home): "Emergency: call 112. Health advice: call 1177."
- No carousel. No stats. No testimonials. No partner logos.

### 5.2 Onboarding (3 steps, one question per screen)
Step 1 of 3: "Who are you?" — cards: Student, Researcher, Working professional, Job seeker, Accompanying partner, Family with children, Other.
Step 2 of 3: "Where will you live?" — select municipality (Västerås in Phase 1), with a note that more places come later.
Step 3 of 3: "When did you arrive or when will you arrive?" — cards: Before arrival, Recently arrived (under 3 months), Settled (over 3 months).
Each step: Back link, progress "Step 2 of 3", primary button "Continue". Final button: "Show my checklist". Save progress if the user leaves.

### 5.3 My checklist
- Heading: "Your settling-in checklist" with a short line: "Based on: Family with children · Västerås · Recently arrived" and a "Change" link.
- Progress: "4 of 12 tasks done" with a thin bar (not colour alone).
- Grouped by information area, collapsed by default except the first unfinished group.
- Each task shows the checklist item, source, and last-checked date.
- Footer note: "Check the official page before you act. Rules can change."

### 5.4 Information article
- H1 title, one-paragraph summary, "What to do" numbered steps, "Official links" list with publisher and checked date, "Last checked: DD Mon YYYY" in the header.
- Badge: Official (navy outline).
- Button at the end: "Report an issue".
- Never write "you are eligible". Write "Check if this applies to you" with the official link.

### 5.5 Events (Phase 1: Västerås, basic filters)
- Filters: date range, format (Online, On site), language. Filters in a panel; on mobile a "Filters" button opens a sheet.
- Result count: "4 events in Västerås".
- Event cards as in section 3. Empty state: "No events match these filters. Clear filters."

### 5.6 Event detail
- Title, date and time with time zone (Europe/Stockholm), location or online link, organiser with Verified label, agenda, language, accessibility notes.
- Primary button: "Register". After registration: "You are registered" banner and "Add to calendar" (ICS download).
- Reminder shown in-app: "Reminder set for 1 day before".

### 5.7 Feedback and follow-up (after event date)
- Banner on My events: "How was the event? Share feedback."
- Form: rating (1–5, labelled), one optional comment, consent checkbox for anonymous use of feedback.
- Follow-up card: a resource and a community group suggestion, each labelled.

### 5.8 Sign in and account
- Email and password or magic link (owner to confirm; default magic link). Guest can continue without an account; saving requires an account, and the page says so.

## 6. Copy rules
- Sentence case for headings and buttons ("Start my checklist", not "START MY CHECKLIST").
- Use "you", never "the user".
- Times in 24-hour format with the local zone.
- Dates as "11 Dec 2026" in English; Swedish and Hindi per locale.
- Explain Swedish terms once: personnummer, BankID, folkbokföring (population registration), SFI (Swedish for Immigrants).
- No exclamation marks in system messages.

## 7. Accessibility (WCAG 2.2 AA)
- Keyboard: every control reachable in logical order; skip link to main content.
- Screen readers: landmarks, headings in order, labelled inputs, announced status banners.
- Contrast: checked on every token pair before release.
- Text resize to 200% without loss; reflow at 320px width.
- No timed actions without an extension.

## 8. Quality bar before demo
- Every Phase 1 screen tested on 375px, 768px, and 1280px widths.
- axe: zero critical or serious issues on each Phase 1 route.
- Three people who did not build the product complete the persona flow without help; record time and where they paused. Fix anything that takes more than 60 seconds to understand.
- Visual review against section 1 rules; remove anything decorative.

## 9. What we deliberately do not do
No hero video, no animated mascots, no gradient buttons, no stock photos of people, no flags as decoration, no official emblems (R-21), no pop-ups on first visit, no chat widget in Phase 1.

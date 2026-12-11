// PRD §12 demo script end to end, plus TC-02/03/04/06/07/08/09/14. 1280 only; runs in order in one worker.
import { test } from '@playwright/test'
import {
  DEMO, EV, clientAs, collectErrors, env, expectNoRawCodes, pageAs, sessionFor, settle, signInAs, stockholmDate, expect } from './support.ts'

test.describe.configure({ mode: 'default', timeout: 180_000 })
test.skip(({ viewport }) => viewport?.width !== 1280, 'journey runs at 1280 only')

const WELCOME = 'Welcome to Västerås: newcomer orientation'
const PAST = 'Welcome evening for newcomers'
const TASK = 'Apply for a school place in Västerås'
const eventLinks = (page: import('@playwright/test').Page) => page.getByRole('main').locator('a[href^="/events/0e"]')

test('PRD §12 1-2: guest onboarding → grouped checklist → official info item (TC-01, TC-04)', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/')
  await page.getByRole('main').getByRole('link', { name: 'Start my checklist' }).first().click()
  await expect(page).toHaveURL(/\/start/)

  await page.getByRole('radio', { name: /Family with children/ }).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByLabel('Municipality').selectOption({ label: 'Västerås' })
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('radio', { name: /Recently arrived/ }).check()
  await page.getByRole('button', { name: 'Show my checklist' }).click()

  await expect(page).toHaveURL(/\/checklist/)
  await settle(page)
  // TC-01: grouped by topic, includes school admission and the welcome-event task.
  await expect(page.getByRole('heading', { level: 2, name: /Children (and|&) school/i })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /school place/i })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /Join a welcome session/i })).toBeVisible()
  await expect(page.getByText(/Sign in to save your progress/)).toBeVisible()

  // TC-04: open a children/school information item from the checklist.
  await page.locator('main a[href^="/info/children_school/"]').first().click()
  await expect(page).toHaveURL(/\/info\/children_school\/[a-z0-9-]+$/)
  await settle(page)
  const main = page.getByRole('main')
  await expect(main.getByText('Official', { exact: true }).first()).toBeVisible()
  await expect(main.getByText(/Västerås stad/).first()).toBeVisible()
  await expect(main.locator('a[href^="https://www.vasteras.se/"]').first()).toBeVisible()
  await expect(main.getByText(/(Last checked|checked)[: ]+\d{1,2} \w{3}\.? \d{4}/i).first()).toBeVisible()
  await expectNoRawCodes(page)
  expect(errors).toEqual([])
})

test('PRD §12 3: sign in, mark a task done; still done after reload and a new sign-in (TC-02)', async ({ page, browser }) => {
  await page.goto('/sign-in?next=/checklist')
  await page.getByLabel('Email address').fill(DEMO.newcomer)
  await page.getByLabel('Password', { exact: true }).fill(env.DEMO_PASSWORD ?? '')
  await page.getByRole('main').getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/checklist/)
  await settle(page)

  // Seed marks the first two tasks done; this one starts open.
  const task = page.getByRole('checkbox', { name: TASK })
  await expect(task).not.toBeChecked()
  await task.check()
  await expect(task).toBeChecked()
  await page.waitForLoadState('networkidle')

  await page.reload()
  await settle(page)
  await expect(task).toBeChecked()

  // A fresh browser with a separate session (= signing in again) still shows it done.
  const other = await pageAs(browser, DEMO.newcomer)
  await other.goto('/checklist')
  await settle(other)
  await expect(other.getByRole('checkbox', { name: TASK })).toBeChecked()
  await other.context().close()
})

test('PRD §12 4: filter → welcome session → register → reminder + calendar → My events (TC-08)', async ({ page }) => {
  const errors = collectErrors(page)
  await signInAs(page, DEMO.newcomer)
  await page.goto('/events')
  await settle(page)
  await page.getByLabel('City').selectOption({ label: 'Västerås' })
  await page.getByLabel('Type of event').selectOption({ label: 'Welcome event' })
  await settle(page)
  await page.getByRole('link', { name: WELCOME }).click()
  await expect(page).toHaveURL(new RegExp(`/events/${EV.welcomeSession}$`))
  await settle(page)

  await page.getByRole('button', { name: 'Register', exact: true }).click()
  await expect(page.getByText('You are registered')).toBeVisible()
  await expect(page.getByText(/Reminder set for/)).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Add to calendar' }).or(page.getByRole('button', { name: 'Add to calendar' })).click()
  expect((await download).suggestedFilename()).toMatch(/\.ics$/)
  await expectNoRawCodes(page)

  // TC-08: the reminder row exists and is due reminder_lead_hours (24) before the start.
  const db = clientAs(DEMO.newcomer)
  const { data: ev } = await db.from('events').select('starts_at').eq('id', EV.welcomeSession).single()
  const { data: reminders } = await db.from('notifications').select('due_at').eq('event_id', EV.welcomeSession).eq('kind', 'reminder')
  expect(reminders ?? []).toHaveLength(1)
  const lead = new Date(String(ev?.starts_at)).getTime() - new Date(String(reminders?.[0]?.due_at)).getTime()
  expect(lead).toBe(24 * 3_600_000)

  await page.goto('/my-events')
  await settle(page)
  await expect(page.getByRole('link', { name: WELCOME })).toBeVisible()
  expect(errors).toEqual([])
})

test('PRD §12 5: feedback on the past event → follow-up resource + suggested group; duplicate blocked (TC-09, FR-10)', async ({ page }) => {
  await signInAs(page, DEMO.newcomer)
  await page.goto('/my-events')
  await settle(page)
  await expect(page.getByText(PAST).first()).toBeVisible()
  await page.goto(`/my-events/${EV.past}/feedback`)
  await settle(page)
  await page.getByRole('radio', { name: /Excellent/ }).check()
  await page.getByRole('button', { name: 'Send feedback' }).click()
  await expect(page.getByText('Thank you. Your feedback is saved.')).toBeVisible()
  await expect(page.getByText('Follow-up resource')).toBeVisible()
  await expect(page.getByText('Suggested group')).toBeVisible()
  await expect(page.locator('main a[href^="/groups/"]').first()).toBeVisible()

  // Second submission is blocked (UI and database).
  await page.reload()
  await settle(page)
  const again = page.getByRole('button', { name: 'Send feedback' })
  if (await again.isVisible()) {
    await page.getByRole('radio', { name: /Excellent/ }).check()
    await again.click()
  }
  await expect(page.getByText('You have already shared feedback for this event.')).toBeVisible()
  const { error } = await clientAs(DEMO.newcomer).from('event_feedback')
    .insert({ event_id: EV.past, user_id: sessionFor(DEMO.newcomer).user.id, rating: 4 })
  expect(error, 'duplicate feedback insert must fail').not.toBeNull()
  await expectNoRawCodes(page)
})

test('PRD §12 6: RLS, a second user cannot see the first user\'s checklist', async () => {
  const firstId = sessionFor(DEMO.newcomer).user.id
  const own = await clientAs(DEMO.newcomer).from('user_checklist_tasks').select('task_id').eq('user_id', firstId)
  expect(own.data?.length ?? 0, 'owner sees own rows (control)').toBeGreaterThan(0)
  const other = await clientAs(DEMO.newcomer2).from('user_checklist_tasks').select('task_id').eq('user_id', firstId)
  expect(other.error).toBeNull()
  expect(other.data).toEqual([])
})

test('TC-03: guest sees public events and info; register and save prompt sign-in', async ({ page }) => {
  await page.goto(`/events/${EV.welcomeSession}`)
  await settle(page)
  await expect(page.getByRole('button', { name: 'Register', exact: true })).toHaveCount(0)
  await page.getByRole('link', { name: 'Sign in to register' }).or(page.getByRole('button', { name: 'Sign in to register' })).click()
  await expect(page).toHaveURL(/\/sign-in/)

  await page.goto('/info/children_school/school-admission-vasteras')
  await settle(page)
  await expect(page.getByText('Sign in to save pages and report issues.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save this page' })).toHaveCount(0)
})

test('TC-06: combined filters return only matching events', async ({ page }) => {
  await page.goto('/events')
  await settle(page)
  await page.getByLabel('City').selectOption({ label: 'Västerås' })
  await page.getByLabel('Event language').selectOption({ label: 'Hindi' })
  await page.getByLabel('Format').selectOption({ label: 'On site' })
  await page.getByLabel('Step-free access only').check()
  await page.getByLabel('From date').fill(stockholmDate(5))
  await page.getByLabel('To date').fill(stockholmDate(7))
  await settle(page)
  // Only "Family welcome afternoon" (day 6, Västerås, en+hi, on site, step-free) matches.
  await expect(eventLinks(page).filter({ hasText: /Family welcome afternoon/ }).first()).toBeVisible()
  const hrefs = new Set(await Promise.all((await eventLinks(page).all()).map((a) => a.getAttribute('href'))))
  expect([...hrefs]).toEqual([`/events/${EV.familyAfternoon}`])

  await page.getByLabel('Format').selectOption({ label: 'Online' })
  await settle(page)
  await expect(page.getByText('No events match these filters.')).toBeVisible()
})

test('TC-07: a full event cannot be registered for', async ({ page }) => {
  await signInAs(page, DEMO.newcomer)
  await page.goto(`/events/${EV.full}`)
  await settle(page)
  await expect(page.getByText('This event is full.').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Register', exact: true })).toHaveCount(0)
  const { error } = await clientAs(DEMO.newcomer).rpc('register_for_event', { p_event: EV.full })
  expect(error?.message).toMatch(/event_full/)
})

test('TC-14: Svenska and हिन्दी change UI strings and html lang; no missing keys', async ({ page }) => {
  // [path, whether the h1 is UI text (event titles are organiser content and stay as written)]
  const pages = [['/', true], ['/checklist', true], ['/events', true], [`/events/${EV.welcomeSession}`, false], ['/info', false]] as const
  for (const [path, uiH1] of pages) {
    await page.goto(path)
    await settle(page)
    const enH1 = await page.locator('h1:visible').innerText()
    for (const [button, lang] of [['Svenska', 'sv'], ['हिन्दी', 'hi'], ['English', 'en']] as const) {
      await page.getByRole('group', { name: /Language|Språk|भाषा/ }).getByRole('button', { name: button }).click()
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await settle(page)
      const text = await page.locator('body').innerText()
      expect(text.match(/\{[a-zA-Z_]+\}|\b[a-z]+\.[a-z]+[A-Z]\w*\b/)?.[0], `placeholder/key visible on ${path} (${lang})`).toBeUndefined()
      await expectNoRawCodes(page)
      if (lang === 'en') continue
      if (uiH1) await expect(page.locator('h1:visible'), `h1 translated on ${path} (${lang})`).not.toHaveText(enH1)
      await expect(page.getByRole('link', { name: 'Events', exact: true }), `nav translated on ${path} (${lang})`).toHaveCount(0)
    }
  }
})

// Organiser, admin, content admin, super admin and account flows (TC-10/11/13/16, D-32, D-33). 1280 only, in order.
// Global teardown (global-setup.ts) deletes zz-test-* users and runs `node scripts/seed.mjs` after the suite.
import { test, type Page } from '@playwright/test'
import {
  DEMO, TEST_PASSWORD, anonClient, checkA11y, expectNoRawCodes, pageAs, randomTestEmail, settle, signUpViaUi, stockholmDate, expect } from './support.ts'

test.describe.configure({ mode: 'default', timeout: 240_000 })
test.skip(({ viewport }) => viewport?.width !== 1280, 'panels run at 1280 only')

const SCAM_POST = 'Cheap apartment contracts available'

/** The innermost list row/card that contains `text` and the named button. */
const rowWith = (page: Page, text: string | RegExp, button: string) =>
  page.locator('tr, li, article, section, div').filter({ hasText: text })
    .filter({ has: page.getByRole('button', { name: button, exact: true }) }).last()

test('TC-10/11: organiser submits → pending and hidden → admin approves → public → audit row', async ({ browser }) => {
  const title = `E2E test event ${Date.now().toString(36)}`
  const org = await pageAs(browser, DEMO.organiser)
  await org.goto('/organiser/events/new')
  await settle(org)
  await org.getByLabel('Title', { exact: true }).fill(title)
  await org.getByLabel('Summary', { exact: true }).fill('An automated acceptance-test event.')
  await org.getByLabel('Category').selectOption({ label: 'Culture' })
  await org.getByRole('radio', { name: 'On site', exact: true }).check()
  await org.getByLabel('Municipality').selectOption({ label: 'Västerås' })
  await org.getByLabel('Venue', { exact: true }).fill('Test hall (demo venue)')
  await org.getByLabel('Start date').fill(stockholmDate(30))
  await org.getByLabel('Start time').fill('18:00')
  await org.getByLabel('End date').fill(stockholmDate(30))
  await org.getByLabel('End time').fill('20:00')
  await org.getByLabel('Number of seats').fill('25')
  await org.getByRole('checkbox', { name: 'English', exact: true }).check()
  await org.getByRole('button', { name: 'Submit for review' }).click()
  await expect(org.getByText('Pending review').first()).toBeVisible()
  await expect(org.getByText(title).first()).toBeVisible()
  await expectNoRawCodes(org)

  const guest = await pageAs(browser)
  await guest.goto('/events')
  await settle(guest)
  await expect(guest.getByText(title)).toHaveCount(0)
  const { data: hidden } = await anonClient().from('events').select('id').eq('title', title)
  expect(hidden, 'pending event not readable by anon').toEqual([])

  const admin = await pageAs(browser, DEMO.admin)
  await admin.goto('/admin/events')
  await settle(admin)
  await rowWith(admin, title, 'Approve').getByRole('button', { name: 'Approve', exact: true }).click()
  await expect(admin.getByText('Event approved. It is now listed on the public events page.')).toBeVisible()
  await expectNoRawCodes(admin)

  await guest.reload()
  await settle(guest)
  await expect(guest.getByRole('link', { name: title })).toBeVisible()

  const sup = await pageAs(browser, DEMO.superadmin)
  await sup.goto('/super/audit')
  await settle(sup)
  await expect(sup.getByRole('row').filter({ hasText: 'Events' }).filter({ hasText: /approved/i }).first()).toBeVisible()
  await checkA11y(sup)
})

test('TC-13: admin hides the reported rental-scam post; members no longer see it', async ({ browser }) => {
  const member = await pageAs(browser, DEMO.newcomer2)
  await member.goto('/groups/vasteras-newcomers')
  await settle(member)
  await expect(member.getByText(SCAM_POST)).toBeVisible()

  const admin = await pageAs(browser, DEMO.admin)
  await admin.goto('/admin/reports')
  await settle(admin)
  await rowWith(admin, SCAM_POST, 'Hide content').getByRole('button', { name: 'Hide content' }).click()
  await expect(admin.getByText('Content hidden and report closed.')).toBeVisible()
  await expectNoRawCodes(admin)

  await member.reload()
  await settle(member)
  await expect(member.getByText(SCAM_POST)).toHaveCount(0)
})

test('Super admin changes applicant@example.com to Organiser and back to Member', async ({ browser }) => {
  const sup = await pageAs(browser, DEMO.superadmin)
  await sup.goto('/super')
  await settle(sup)
  await sup.getByLabel('Search by email or name').fill(DEMO.applicant)
  await sup.getByRole('main').getByRole('button', { name: 'Search', exact: true }).click()
  await settle(sup)
  for (const role of ['Organiser', 'Member']) {
    await sup.getByLabel(`New role for ${DEMO.applicant}`).selectOption({ label: role })
    await rowWith(sup, DEMO.applicant, 'Change role').getByRole('button', { name: 'Change role' }).click()
    await sup.getByRole('button', { name: 'Yes, change the role' }).click()
    await expect(sup.getByText(`Role changed. ${DEMO.applicant} is now ${role}.`)).toBeVisible()
  }
  await expectNoRawCodes(sup)
})

test('Admin impact dashboard shows the five brief measures', async ({ browser }) => {
  const admin = await pageAs(browser, DEMO.admin)
  await admin.goto('/admin')
  await settle(admin)
  const main = admin.getByRole('main')
  for (const measure of [/checklist/i, /time to (first|reliable)/i, /registrations/i, /attendance/i, /repeat/i, /feedback|rating/i]) {
    await expect(main.getByText(measure).first(), `measure ${measure}`).toBeVisible()
  }
  await expect(main.getByText(/synthetic/i).first()).toBeVisible()
  await expectNoRawCodes(admin)
})

test('Content admin opens the content dashboard and information base, not events or users (D-32)', async ({ browser }) => {
  const page = await pageAs(browser, DEMO.content)
  await page.goto('/admin')
  await settle(page)
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/do not have access/)
  await expect(page.getByRole('main').getByText(/sources/i).first()).toBeVisible()
  await page.goto('/admin/info')
  await settle(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Information base/)
  for (const path of ['/admin/events', '/super']) {
    await page.goto(path)
    await settle(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('You do not have access to this page')
  }
})

test('Invitation: super admin invites an organiser by email; wrong account is refused; invitee accepts (D-33)', async ({ browser }) => {
  const email = randomTestEmail()
  const sup = await pageAs(browser, DEMO.superadmin)
  await sup.goto('/super')
  await settle(sup)
  const panel = sup.locator('section, form').filter({ has: sup.getByRole('heading', { name: /invit/i }) }).last()
  await panel.getByLabel(/email/i).fill(email)
  await panel.getByLabel(/role/i).selectOption({ label: 'Organiser' })
  await panel.getByRole('button', { name: /invit|create|send/i }).first().click()
  const linkText = sup.getByText(/\/invite\/[0-9a-f-]{36}/).or(sup.locator('input[value*="/invite/"]')).first()
  await expect(linkText).toBeVisible()
  const raw = (await linkText.getAttribute('value')) ?? (await linkText.innerText())
  const token = raw.match(/\/invite\/([0-9a-f-]{36})/)?.[1]
  expect(token, 'invite link with token').toBeTruthy()
  await expectNoRawCodes(sup)

  // A different signed-in user is refused.
  const other = await pageAs(browser, DEMO.newcomer2)
  await other.goto(`/invite/${token}`)
  await settle(other)
  const accept = other.getByRole('button', { name: 'Accept invitation' })
  if (await accept.isVisible()) await accept.click()
  await expect(other.getByText(/sent to a different email address/)).toBeVisible()

  // The invitee signs up in a fresh browser, opens the link and accepts.
  const invitee = await pageAs(browser)
  await signUpViaUi(invitee, email, `/invite/${token}`)
  await invitee.goto(`/invite/${token}`)
  await settle(invitee)
  await invitee.getByRole('button', { name: 'Accept invitation' }).click()
  await expect(invitee.getByText('Done. Your role is now Organiser.')).toBeVisible()
  await invitee.reload()
  await settle(invitee)
  await expect(invitee.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Organiser', exact: true })).toBeVisible()
  await checkA11y(invitee)
})

test('TC-16: new user downloads their data and deletes the account', async ({ browser }) => {
  const email = randomTestEmail()
  const page = await pageAs(browser)
  await signUpViaUi(page, email, '/account')
  await page.goto('/account')
  await settle(page)
  await expect(page.getByText(email).first()).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download my data' }).click()
  expect((await download).suggestedFilename()).toMatch(/\.json$/)

  const openDelete = page.getByRole('button', { name: 'Delete my account', exact: true })
  if (await openDelete.isVisible()) await openDelete.click()
  await page.getByLabel('To confirm, type DELETE').fill('DELETE')
  await page.getByRole('button', { name: 'Delete my account permanently' }).click()
  await expect(page.getByText('Your account and data have been deleted.')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('link', { name: 'Sign in', exact: true }).first()).toBeVisible()

  const { error } = await anonClient().auth.signInWithPassword({ email, password: TEST_PASSWORD })
  expect(error, 'deleted account can no longer sign in').not.toBeNull()
})

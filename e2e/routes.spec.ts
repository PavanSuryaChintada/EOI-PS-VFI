// Crawler: every route in BUILD_CONTRACT §3 + §8 + §10, as the right role, at 375/768/1280.
// Each visit: exactly one visible h1, no page/console errors, no raw codes, axe clean.
import { test, type Page } from '@playwright/test'
import { DEMO, EV, anonClient, checkA11y, collectErrors, expectNoRawCodes, settle, signInAs, expect } from './support.ts'

const INFO_SLUG = 'school-admission-vasteras'
const BAD_INVITE = '00000000-0000-4000-8000-000000000000'

test.describe.configure({ timeout: 90_000 })

type Visit = { path: string; as?: string; expectText?: RegExp }
const visits: Visit[] = [
  // Public (guest)
  ...['/', '/start', '/checklist', '/info', '/info?q=bank', '/info/children_school', `/info/children_school/${INFO_SLUG}`,
    '/events', `/events/${EV.welcomeSession}`, `/events/${EV.past}`, `/events/${EV.full}`, '/groups', '/groups/vasteras-newcomers',
    '/sign-in', '/sign-up', '/accessibility', '/privacy', '/terms', '/sources-policy', '/contact', '/no-such-page',
  ].map((path) => ({ path })),
  { path: `/invite/${BAD_INVITE}`, expectText: /can no longer be used/i },
  // Newcomer (user)
  ...['/checklist', `/info/children_school/${INFO_SLUG}`, `/events/${EV.welcomeSession}`, '/my-events',
    `/my-events/${EV.past}/feedback`, `/my-events/${EV.past}/certificate`, `/events/${EV.live}/live`, '/notifications',
    '/account', '/organiser', '/organiser/apply', '/groups/vasteras-newcomers',
  ].map((path) => ({ path, as: DEMO.newcomer })),
  // Organiser
  ...['/organiser', '/organiser/events/new', `/organiser/events/${EV.welcomeSession}`, `/organiser/events/${EV.welcomeSession}/edit`,
    `/organiser/events/${EV.live}`,
  ].map((path) => ({ path, as: DEMO.organiser })),
  // Admin
  ...['/admin', '/admin/events', '/admin/organisers', '/admin/info', '/admin/info/:infoId', '/admin/reports']
    .map((path) => ({ path, as: DEMO.admin })),
  // Content admin (D-32): dashboard + information only
  ...['/admin', '/admin/info', '/admin/info/:infoId'].map((path) => ({ path, as: DEMO.content })),
  // Super admin
  ...['/super', '/super/audit', '/super/settings'].map((path) => ({ path, as: DEMO.superadmin })),
]

const NO_ACCESS = /You do not have access to this page/
const noAccess: Visit[] = [
  ...['/admin', '/admin/events', '/super', '/organiser/events/new'].map((path) => ({ path, as: DEMO.newcomer })),
  ...['/admin/events', '/admin/organisers', '/admin/reports', '/super'].map((path) => ({ path, as: DEMO.content })),
  { path: '/admin', as: DEMO.organiser },
]

const protectedForGuests = ['/my-events', `/my-events/${EV.past}/feedback`, `/events/${EV.live}/live`, '/notifications',
  '/account', '/organiser', '/organiser/events/new', '/admin', '/admin/info', '/super']

let infoId = ''
async function resolve(path: string) {
  if (!path.includes(':infoId')) return path
  if (!infoId) {
    const { data, error } = await anonClient().from('info_items').select('id').eq('slug', INFO_SLUG).single()
    if (error) throw error
    infoId = String(data.id)
  }
  return path.replace(':infoId', infoId)
}

async function visitAndCheck(page: Page, v: Visit) {
  const errors = collectErrors(page)
  if (v.as) await signInAs(page, v.as)
  await page.goto(await resolve(v.path))
  await settle(page)
  await expect(page.locator('h1:visible'), 'exactly one visible h1').toHaveCount(1)
  if (v.expectText) await expect(page.getByText(v.expectText).first()).toBeVisible()
  await expectNoRawCodes(page)
  expect(errors, 'page errors / console errors').toEqual([])
  await checkA11y(page)
}

for (const v of visits) {
  test(`${v.as ?? 'guest'} ${v.path}`, async ({ page }) => visitAndCheck(page, v))
}

for (const v of noAccess) {
  test(`${v.as} sees no-access on ${v.path}`, async ({ page }) => {
    await visitAndCheck(page, { ...v, expectText: NO_ACCESS })
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(NO_ACCESS)
  })
}

for (const path of protectedForGuests) {
  test(`guest is sent to sign-in from ${path}`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveURL(new RegExp(`/sign-in\\?next=${encodeURIComponent(path).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
  })
}

// Shared helpers for the acceptance suite. Demo password and tokens stay in memory or the OS temp dir, never in output.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect as baseExpect, type Browser, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { createClient, type Session } from '@supabase/supabase-js'

// The dev server compiles pages on first visit; 5 s is too tight on the build machine.
export const expect = baseExpect.configure({ timeout: 15_000 })

export const BASE_URL = 'http://127.0.0.1:5173'
export const SESSIONS_FILE = path.join(os.tmpdir(), 'welcome-newbie-e2e-sessions.json')

export const DEMO = {
  newcomer: 'newcomer@example.com',
  newcomer2: 'newcomer2@example.com',
  organiser: 'organiser@example.com',
  applicant: 'applicant@example.com',
  admin: 'admin@example.com',
  content: 'content@example.com',
  superadmin: 'superadmin@example.com',
} as const

/** Fixed ids from supabase/seed/03_demo.sql. */
export const EV = {
  welcomeSession: '0e000000-0000-4000-8000-000000000001',
  familyAfternoon: '0e000000-0000-4000-8000-000000000002',
  full: '0e000000-0000-4000-8000-000000000011',
  past: '0e000000-0000-4000-8000-000000000012',
  live: '0e000000-0000-4000-8000-000000000013',
  pending: '0e000000-0000-4000-8000-000000000014',
} as const

export const env: Record<string, string> = Object.fromEntries(
  fs.readFileSync(path.resolve(import.meta.dirname, '../.env'), 'utf8').split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
)

const AUTH_KEY = `sb-${new URL(env.VITE_SUPABASE_URL ?? '').hostname.split('.')[0]}-auth-token`

export const anonClient = () =>
  createClient(env.VITE_SUPABASE_URL ?? '', env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '', { auth: { persistSession: false } })

/** A supabase-js client acting as the given demo user (publishable key + that user's JWT, so RLS applies). */
export function clientAs(email: string) {
  const s = sessionFor(email)
  return createClient(env.VITE_SUPABASE_URL ?? '', env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '', {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${s.access_token}` } },
  })
}

export async function passwordSignIn(email: string, password = env.DEMO_PASSWORD ?? ''): Promise<Session> {
  const { data, error } = await anonClient().auth.signInWithPassword({ email, password })
  if (error || !data.session) throw new Error(`Sign-in failed for ${email}: ${error?.message ?? 'no session'}`)
  return data.session
}

/** Sessions are created once in global-setup (avoids the auth rate limit) and read here. */
export function sessionFor(email: string): Session {
  const all = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8')) as Record<string, Session>
  const s = all[email]
  if (!s) throw new Error(`No cached session for ${email}; is it in DEMO and global-setup?`)
  return s
}

/** Signs the page in by injecting a Supabase session into localStorage (same as scripts/shot.mjs). Call before goto. */
export async function signInAs(page: Page, email: string, session: Session = sessionFor(email)) {
  await page.context().addInitScript({
    content: `localStorage.setItem(${JSON.stringify(AUTH_KEY)}, ${JSON.stringify(JSON.stringify(session))})`,
  })
}

/** New 1280px context + page, optionally signed in. */
export async function pageAs(browser: Browser, email?: string): Promise<Page> {
  const context = await browser.newContext({ baseURL: BASE_URL, viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  if (email) await signInAs(page, email)
  return page
}

/** Collects uncaught page errors and console.error messages from now on. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()} @ ${m.location().url}`)
  })
  return errors
}

const RAW_CODES =
  /\b(not_signed_in|event_not_open|event_full|not_registered|forbidden|not_pending|wrong_code|permission denied|undefined|NaN)\b|\[object Object\]/i

/** Fails if an untranslated RPC error code or a JS artefact is visible. */
export async function expectNoRawCodes(page: Page) {
  const text = await page.locator('body').innerText()
  const hit = text.match(RAW_CODES)
  expect(hit?.[0], `raw code visible on ${page.url()}`).toBeUndefined()
}

/** Waits until the lazy page has rendered and its data has loaded. */
export async function settle(page: Page) {
  await page.waitForLoadState('networkidle')
  await expect(page.locator('.loading')).toHaveCount(0, { timeout: 15_000 })
}

/** axe with WCAG 2.0/2.1/2.2 A+AA tags; fails on critical or serious, listing rule id and targets. */
export async function checkA11y(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  const bad = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
  const summary = bad.map((v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(' | ')}`)
  if (summary.length) console.log(`axe ${page.url()}\n  ${summary.join('\n  ')}`)
  expect(summary, `axe critical/serious violations on ${page.url()}`).toEqual([])
}

/** Local Stockholm date d days from today, as YYYY-MM-DD (what <input type=date> takes). */
export function stockholmDate(d: number): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date(Date.now() + d * 86_400_000))
}

export const randomTestEmail = () => `zz-test-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}@example.com`
export const TEST_PASSWORD = `E2e-${Math.random().toString(36).slice(2)}-pw`

/** Signs up a brand-new user through the UI (project auto-confirms email). */
export async function signUpViaUi(page: Page, email: string, next = '/') {
  await page.goto(`/sign-up?next=${encodeURIComponent(next)}`)
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(TEST_PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).not.toHaveURL(/\/sign-up/, { timeout: 15_000 })
}

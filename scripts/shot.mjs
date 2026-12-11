// Visual check helper for agents: screenshots a page, optionally signed in as a demo account.
// node scripts/shot.mjs --url http://localhost:5173/checklist --out tmp-shots/checklist.png [--width 1280] [--as newcomer@example.com] [--lang sv]
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'

const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((s) => {
  const [k, ...v] = s.trim().split(' ')
  return [k, v.join(' ')]
}))
if (!args.url || !args.out) throw new Error('Usage: --url <url> --out <file.png> [--width 1280] [--as email] [--lang en|sv|hi]')

const env = Object.fromEntries(fs.readFileSync(path.resolve(import.meta.dirname, '../.env'), 'utf8').split(/\r?\n/)
  .filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))

const browser = await chromium.launch()
const width = Number(args.width || 1280)
const context = await browser.newContext({ viewport: { width, height: 900 } })
if (args.as) {
  const sb = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } })
  const { data, error } = await sb.auth.signInWithPassword({ email: args.as, password: env.DEMO_PASSWORD })
  if (error) throw error
  const key = `sb-${new URL(env.VITE_SUPABASE_URL).hostname.split('.')[0]}-auth-token`
  await context.addInitScript(([k, v]) => localStorage.setItem(k, v), [key, JSON.stringify(data.session)])
}
if (args.lang) {
  await context.addInitScript((lang) => {
    const k = 'wn-ui'
    const cur = JSON.parse(localStorage.getItem(k) || '{"state":{},"version":0}')
    cur.state = { ...cur.state, lang }
    localStorage.setItem(k, JSON.stringify(cur))
  }, args.lang)
}
const page = await context.newPage()
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto(args.url, { waitUntil: 'load' })
await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
await page.waitForTimeout(Number(args.wait || 400))
fs.mkdirSync(path.dirname(args.out), { recursive: true })
await page.screenshot({ path: args.out, fullPage: true })
console.log(`Saved ${args.out}${errors.length ? `\nConsole errors:\n${errors.join('\n')}` : '\nNo console errors.'}`)
await browser.close()

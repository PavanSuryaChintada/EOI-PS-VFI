// Resets the demo: ensures demo accounts exist (Auth admin API), then runs supabase/seed/*.sql in one transaction.
// Server-side only: uses SUPABASE_SECRET_KEY and SUPABASE_DB_URL from .env. Synthetic data only.
import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'
import { createClient } from '@supabase/supabase-js'

const root = path.resolve(import.meta.dirname, '..')
const env = Object.fromEntries(
  fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
)
for (const k of ['VITE_SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'SUPABASE_DB_URL', 'DEMO_PASSWORD']) {
  if (!env[k]) throw new Error(`Missing ${k} in .env`)
}

export const DEMO_USERS = [
  { email: 'newcomer@example.com', display_name: 'Meera (demo)' },
  { email: 'newcomer2@example.com', display_name: 'Arjun (demo)' },
  { email: 'organiser@example.com', display_name: 'Sara (demo organiser)' },
  { email: 'organiser2@example.com', display_name: 'Johan (demo organiser)' },
  { email: 'applicant@example.com', display_name: 'Priya (demo applicant)' },
  { email: 'content@example.com', display_name: 'Noor (demo content admin)' },
  { email: 'admin@example.com', display_name: 'Lina (demo administrator)' },
  { email: 'superadmin@example.com', display_name: 'Erik (demo super admin)' },
]

const admin = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const { data: list, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 })
if (listError) throw listError
for (const u of DEMO_USERS) {
  const existing = list.users.find((x) => x.email === u.email)
  const attrs = { password: env.DEMO_PASSWORD, email_confirm: true, user_metadata: { display_name: u.display_name } }
  const { error } = existing
    ? await admin.auth.admin.updateUserById(existing.id, attrs)
    : await admin.auth.admin.createUser({ email: u.email, ...attrs })
  if (error) throw new Error(`${u.email}: ${error.message}`)
}
console.log(`Demo accounts ready: ${DEMO_USERS.length}`)

const files = fs.readdirSync(path.join(root, 'supabase/seed')).filter((f) => f.endsWith('.sql')).sort()
const db = new pg.Client({ connectionString: env.SUPABASE_DB_URL })
await db.connect()
try {
  await db.query('begin')
  for (const f of files) {
    await db.query(fs.readFileSync(path.join(root, 'supabase/seed', f), 'utf8'))
    console.log(`Applied ${f}`)
  }
  await db.query('commit')
} catch (e) {
  await db.query('rollback')
  throw e
} finally {
  await db.end()
}
console.log('Seed complete.')

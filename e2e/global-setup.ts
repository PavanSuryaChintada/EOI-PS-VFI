// Resets demo data before the suite, caches one session per demo role, and resets again afterwards.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { DEMO, SESSIONS_FILE, env, passwordSignIn } from './support.ts'

const root = path.resolve(import.meta.dirname, '..')
const seed = () => execFileSync(process.execPath, ['scripts/seed.mjs'], { cwd: root, stdio: 'inherit' })

/** Deletes accounts created by this suite (zz-test-*@example.com only). Server-side key, Node only. */
async function deleteTestUsers() {
  const admin = createClient(env.VITE_SUPABASE_URL ?? '', env.SUPABASE_SECRET_KEY ?? '', { auth: { persistSession: false } })
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 })
  if (error) throw error
  for (const u of data.users.filter((x) => /^zz-test-.*@example\.com$/.test(x.email ?? ''))) {
    await admin.auth.admin.deleteUser(u.id)
  }
}

export default async function globalSetup() {
  await deleteTestUsers()
  seed()
  const sessions = Object.fromEntries(
    await Promise.all(Object.values(DEMO).map(async (email) => [email, await passwordSignIn(email)] as const)),
  )
  fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions), { mode: 0o600 })
  // Returned function = global teardown: leave a clean demo behind.
  return async () => {
    fs.rmSync(SESSIONS_FILE, { force: true })
    await deleteTestUsers()
    seed()
  }
}

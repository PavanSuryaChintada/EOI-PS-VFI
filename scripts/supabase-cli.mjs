// Runs the local Supabase CLI with values from .env, without a shell (no quoting issues on Windows).
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

process.loadEnvFile('.env')

const cli = createRequire(import.meta.url).resolve('supabase/dist/supabase.js')

/** Returns the env value or exits with a clear message. */
export function requireEnv(name) {
  const value = process.env[name]
  if (!value) {
    console.error(`Missing ${name} in .env (see .env.example).`)
    process.exit(1)
  }
  return value
}

/** Runs `supabase <args>`; stdout is captured when `capture` is true. */
export function supabase(args, { capture = false } = {}) {
  return spawnSync(process.execPath, [cli, ...args], {
    stdio: ['inherit', capture ? 'pipe' : 'inherit', 'inherit'],
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
}

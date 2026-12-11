// npm run db:types — regenerates src/shared/db.types.ts from the linked Supabase project.
import { writeFileSync } from 'node:fs'
import { requireEnv, supabase } from './supabase-cli.mjs'

requireEnv('SUPABASE_ACCESS_TOKEN')
const ref = requireEnv('SUPABASE_PROJECT_REF')
const out = 'src/shared/db.types.ts'

const res = supabase(['gen', 'types', 'typescript', '--project-id', ref, '--schema', 'public'], { capture: true })
// Never overwrite the existing types with an error or empty output.
if (res.status !== 0 || !res.stdout.includes('export type Database')) {
  console.error(`supabase gen types failed (exit ${res.status}); ${out} was not changed.`)
  process.exit(res.status || 1)
}
writeFileSync(out, res.stdout)
console.log(`Wrote ${out}`)

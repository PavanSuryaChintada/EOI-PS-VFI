// npm run db:push — applies supabase/migrations to the database in SUPABASE_DB_URL.
import { requireEnv, supabase } from './supabase-cli.mjs'

const dbUrl = requireEnv('SUPABASE_DB_URL')
const res = supabase(['db', 'push', '--db-url', dbUrl, ...process.argv.slice(2)])
process.exit(res.status ?? 1)

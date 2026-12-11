import { createClient } from '@supabase/supabase-js'
import type { Database } from './db.types'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env and fill them in.')
}

export const supabase = createClient<Database>(url, key)

/** Returns `data` from a Supabase response, or throws its error (for useQuery). */
export function unwrap<T>(res: { data: T; error: null } | { data: null; error: { message: string } }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

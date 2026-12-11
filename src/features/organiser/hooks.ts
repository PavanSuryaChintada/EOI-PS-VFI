import { useCallback, useState } from 'react'
import type { Tables } from '../../shared/db.types'
import { actionErrorKey, type ActionErrorKey } from '../../domain/organiser'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { useSession } from '../../state/session'

/** The signed-in user's organisation row (any status), or null if they have not applied. */
export function useMyOrganiser() {
  const userId = useSession((s) => s.user?.id)
  return useQuery(
    async () => (userId ? unwrap<Tables<'organisers'> | null>(await supabase.from('organisers').select('*').eq('owner_id', userId).maybeSingle()) : null),
    [userId],
  )
}

type DbResult = { error: { code?: string; message?: string } | null }

/** Runs one database write with a busy flag and a translated error key. Resolves to the error key, or null on success. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ActionErrorKey | null>(null)
  const run = useCallback(async (write: () => PromiseLike<DbResult>): Promise<ActionErrorKey | null> => {
    setBusy(true)
    setError(null)
    let key: ActionErrorKey | null
    try {
      const { error: dbError } = await write()
      key = dbError ? actionErrorKey(dbError) : null
    } catch (e) {
      key = actionErrorKey({ message: String(e) })
    }
    setError(key)
    setBusy(false)
    return key
  }, [])
  return { busy, error, run, setError }
}

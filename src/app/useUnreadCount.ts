import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase } from '../shared/supabase'
import { useSession } from '../state/session'

/** Unread, due in-app notifications for the nav label. 0 on any error (e.g. the table does not exist yet). */
export function useUnreadCount(): number {
  const userId = useSession((s) => s.user?.id)
  const { pathname } = useLocation()
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!userId) return
    let active = true
    // shortcut: untyped client until db.types includes `notifications`; drop the cast after `npm run db:types`.
    ;(supabase as unknown as SupabaseClient)
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('read_at', null)
      .lte('due_at', new Date().toISOString())
      .then(({ count: c, error }) => {
        if (active) setCount(error ? 0 : (c ?? 0))
      })
    return () => {
      active = false
    }
  }, [userId, pathname])

  return userId ? count : 0
}

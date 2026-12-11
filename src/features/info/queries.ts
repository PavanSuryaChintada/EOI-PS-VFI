import { staleDays } from '../../domain/info'
import { STALE_AFTER_DAYS } from '../../shared/format'
import { supabase, unwrap } from '../../shared/supabase'

/** app_settings.stale_after_days (default 90). Shared by the checklist and the information pages. */
export async function loadStaleAfterDays(): Promise<number> {
  const row = await supabase.from('app_settings').select('value').eq('key', 'stale_after_days').maybeSingle().then(unwrap)
  return staleDays(row?.value, STALE_AFTER_DAYS)
}

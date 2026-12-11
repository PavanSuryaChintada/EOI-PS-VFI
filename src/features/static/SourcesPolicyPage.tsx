import { STALE_AFTER_DAYS } from '../../shared/format'
import { useStrings } from '../../shared/i18n'
import { supabase } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { StaticPage } from './StaticPage'
import { strings } from './strings'

/** The live threshold an administrator set (app_settings.stale_after_days); the default until it loads or if it fails. */
async function loadStaleDays(): Promise<number> {
  const { data } = await supabase.from('app_settings').select('value').eq('key', 'stale_after_days').maybeSingle()
  return typeof data?.value === 'number' ? data.value : STALE_AFTER_DAYS
}

export default function SourcesPolicyPage() {
  const t = useStrings(strings)
  const days = useQuery(loadStaleDays, []).data ?? STALE_AFTER_DAYS
  return <StaticPage page={t.sources} vars={{ days }} />
}

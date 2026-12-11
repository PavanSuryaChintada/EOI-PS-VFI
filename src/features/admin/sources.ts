import { todayInSweden } from '../../domain/admin'
import { supabase } from '../../shared/supabase'

/** Sets a source's last-checked date to today in Sweden (audited by the database). */
export const markSourceChecked = (id: string) => supabase.from('info_sources').update({ last_checked: todayInSweden() }).eq('id', id)

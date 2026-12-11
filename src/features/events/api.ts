import { useCallback } from 'react'
import type { Tables } from '../../shared/db.types'
import { formatDate, formatTime } from '../../shared/format'
import { useStrings } from '../../shared/i18n'
import { useUi } from '../../state/ui'
import { supabase, unwrap } from '../../shared/supabase'
import { errorKey } from '../../domain/events'
import { strings } from './strings'

/** Event row with the organiser fields every event screen shows (name + Verified state). */
export const EVENT_SELECT = '*, organisers(name, kind, status)'
export type EventRow = Tables<'events'> & { organisers: Pick<Tables<'organisers'>, 'name' | 'kind' | 'status'> | null }
export type Registration = Pick<Tables<'event_registrations'>, 'status' | 'networking_opt_in' | 'checked_in_at'>
export type Resource = Tables<'event_resources'>

export async function fetchEvent(id: string): Promise<EventRow | null> {
  return unwrap(await supabase.from('events').select(EVENT_SELECT).eq('id', id).maybeSingle())
}

/** The caller's registration for one event, or null. */
export async function fetchRegistration(eventId: string, userId: string | undefined): Promise<Registration | null> {
  if (!userId) return null
  return unwrap(
    await supabase
      .from('event_registrations')
      .select('status, networking_opt_in, checked_in_at')
      .eq('event_id', eventId)
      .eq('user_id', userId)
      .maybeSingle(),
  )
}

export async function fetchUpdates(eventId: string): Promise<Tables<'event_updates'>[]> {
  return unwrap(await supabase.from('event_updates').select('*').eq('event_id', eventId).order('created_at', { ascending: false }))
}

/** Resources for some events. Recordings appear only when the organiser confirmed participants consented. */
export async function fetchResources(eventIds: string[]): Promise<Resource[]> {
  if (eventIds.length === 0) return []
  return visibleResources(unwrap(await supabase.from('event_resources').select('*').in('event_id', eventIds).order('created_at')))
}

export function visibleResources(rows: Resource[]): Resource[] {
  return rows.filter((r) => r.kind !== 'recording' || r.consent_confirmed)
}

/** Translates a Supabase error into a sentence that says what happened (never the raw code). */
export function useErrorText(): (error: { message?: string; code?: string } | null) => string {
  const t = useStrings(strings)
  return useCallback((error) => t.errors[errorKey(error)], [t])
}

/** Opens Directions for an address in OpenStreetMap. */
export function directionsUrl(address: string): string {
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(address)}`
}

/** "14 Dec 2026, 17:30–19:30" in Swedish time. */
export function useEventWhen(): (e: Pick<EventRow, 'starts_at' | 'ends_at'>) => string {
  const lang = useUi((s) => s.lang)
  return (e) => `${formatDate(e.starts_at, lang)}, ${formatTime(e.starts_at, lang)}–${formatTime(e.ends_at, lang)}`
}

export function languageList(codes: string[], names: Record<string, string>): string {
  return codes.map((c) => names[c] ?? c).join(', ')
}

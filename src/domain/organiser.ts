// Organiser console: status labels, participation trends, poll shares, application checks, error mapping.
import type { Database, Enums } from '../shared/db.types'
import type { BadgeKind } from '../shared/ui'
import { isHttpsUrl, type EventStatus } from './eventForm'

/** Status → badge style. The badge always shows the status text too (colour is never the only signal). */
export function statusBadgeKind(status: EventStatus): BadgeKind {
  switch (status) {
    case 'approved':
      return 'verified'
    case 'pending':
      return 'pending'
    case 'rejected':
      return 'stale'
    default:
      return 'neutral'
  }
}

type StatRow = Database['public']['Functions']['organiser_stats']['Returns'][number]

export type TrendRow = {
  eventId: string
  title: string
  startsAt: string
  capacity: number
  registered: number
  checkedIn: number
  feedbackCount: number
  /** null when nobody rated the event yet. */
  avgRating: number | null
}

/** Published events in date order, for the participation view. Aggregates only, never people. */
export function trendRows(stats: StatRow[]): TrendRow[] {
  return stats
    .filter((s) => s.status === 'approved')
    .map((s) => ({
      eventId: s.event_id,
      title: s.title,
      startsAt: s.starts_at,
      capacity: s.capacity,
      registered: s.registered,
      checkedIn: Number(s.checked_in),
      feedbackCount: Number(s.feedback_count),
      avgRating: s.avg_rating == null ? null : Number(s.avg_rating),
    }))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}

export type DashboardKpis = {
  upcomingEvents: number
  registrations: number
  /** Checked in ÷ registered for events that have started; null before any such event has registrations. */
  attendancePct: number | null
  /** Weighted by responses; null when nobody rated yet. */
  avgRating: number | null
  responses: number
}

/** Splits published events at `now` and computes the KPI tiles. Aggregates only. */
export function organiserDashboard(rows: TrendRow[], now: Date): { upcoming: TrendRow[]; past: TrendRow[]; kpis: DashboardKpis } {
  const upcoming = rows.filter((r) => new Date(r.startsAt) > now)
  const past = rows.filter((r) => new Date(r.startsAt) <= now)
  const sum = (list: TrendRow[], f: (r: TrendRow) => number) => list.reduce((n, r) => n + f(r), 0)
  const pastRegistered = sum(past, (r) => r.registered)
  const responses = sum(rows, (r) => (r.avgRating == null ? 0 : r.feedbackCount))
  return {
    upcoming,
    past,
    kpis: {
      upcomingEvents: upcoming.length,
      registrations: sum(rows, (r) => r.registered),
      attendancePct: pastRegistered ? percent(sum(past, (r) => r.checkedIn), pastRegistered) : null,
      avgRating: responses ? Math.round((sum(rows, (r) => (r.avgRating ?? 0) * r.feedbackCount) / responses) * 100) / 100 : null,
      responses,
    },
  }
}

/** Average rating with one decimal in the reader's locale: 4.5 (en), 4,5 (sv). */
export function formatRating(value: number, lang: string): string {
  return value.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

/** Whole-number percentage, 0 when the total is 0. */
export function percent(value: number, total: number): number {
  return total > 0 ? Math.round((value / total) * 100) : 0
}

export type PollShare = { optionId: string; label: string; votes: number; pct: number }

export function pollShares(results: { option_id: string; label: string; votes: number }[]): { total: number; options: PollShare[] } {
  const total = results.reduce((n, r) => n + Number(r.votes), 0)
  return {
    total,
    options: results.map((r) => ({ optionId: r.option_id, label: r.label, votes: Number(r.votes), pct: percent(Number(r.votes), total) })),
  }
}

export const POLL_MIN_OPTIONS = 2
export const POLL_MAX_OPTIONS = 6

/** Trimmed non-empty poll options, or null if there are fewer than 2 or more than 6. */
export function cleanPollOptions(options: string[]): string[] | null {
  const clean = options.map((o) => o.trim()).filter(Boolean)
  return clean.length >= POLL_MIN_OPTIONS && clean.length <= POLL_MAX_OPTIONS ? clean : null
}

// ---------- Organiser application ----------

export type ApplicationValues = { name: string; kind: Enums<'organiser_kind'> | ''; website: string; description: string }
export type ApplicationField = keyof ApplicationValues
export type ApplicationErrorKey = 'nameRequired' | 'nameShort' | 'kindRequired' | 'httpsUrl' | 'descriptionRequired'

export function validateApplication(v: ApplicationValues): Partial<Record<ApplicationField, ApplicationErrorKey>> {
  const e: Partial<Record<ApplicationField, ApplicationErrorKey>> = {}
  const name = v.name.trim()
  if (!name) e.name = 'nameRequired'
  else if (name.length < 2) e.name = 'nameShort'
  if (!v.kind) e.kind = 'kindRequired'
  if (v.website.trim() && !isHttpsUrl(v.website)) e.website = 'httpsUrl'
  if (!v.description.trim()) e.description = 'descriptionRequired'
  return e
}

// ---------- Errors ----------

export type ActionErrorKey = 'permission' | 'notRegistered' | 'notFound' | 'duplicate' | 'invalid' | 'network' | 'generic'

/**
 * Maps a Supabase error to a message key. RPCs raise stable snake_case messages (forbidden, not_registered,
 * not_found); RLS refusals carry code 42501; PGRST116 means the row was not found or is no longer editable.
 */
export function actionErrorKey(error: { code?: string; message?: string }): ActionErrorKey {
  if (error.code === '42501' || error.message === 'forbidden') return 'permission'
  if (error.message === 'not_registered') return 'notRegistered'
  if (error.message === 'not_found' || error.code === 'PGRST116') return 'notFound'
  if (error.code === '23505') return 'duplicate'
  if (error.code === '23514' || error.code === '22P02') return 'invalid'
  if (error.message?.includes('Failed to fetch')) return 'network'
  return 'generic'
}

// Pure event rules shared by the event pages. Times are ISO strings from the database.

type Seats = { capacity: number; registered_count: number }
type Timed = { starts_at: string; ends_at: string }

export type Availability = 'full' | 'few' | 'open'

/** "Few seats left" from this many seats down. */
export const FEW_SEATS = 5

/** Check-in and the live page open this long before the start (matches check_in() in SQL). */
const LIVE_LEAD_MS = 2 * 3_600_000

export function seatsLeft(e: Seats): number {
  return Math.max(0, e.capacity - e.registered_count)
}

export function availability(e: Seats): Availability {
  const left = seatsLeft(e)
  if (left === 0) return 'full'
  return left <= FEW_SEATS ? 'few' : 'open'
}

/** From 2 hours before the start until the end: the check-in window. */
export function isLive(e: Timed, now: Date = new Date()): boolean {
  const t = now.getTime()
  return t >= new Date(e.starts_at).getTime() - LIVE_LEAD_MS && t <= new Date(e.ends_at).getTime()
}

export function isPast(e: Timed, now: Date = new Date()): boolean {
  return new Date(e.ends_at).getTime() < now.getTime()
}

export function hasStarted(e: Timed, now: Date = new Date()): boolean {
  return new Date(e.starts_at).getTime() <= now.getTime()
}

/** Feedback is open to registered people once the event has ended (matches can_give_feedback() in SQL). */
export function feedbackOpen(e: Timed, registered: boolean, now: Date = new Date()): boolean {
  return registered && isPast(e, now)
}

/** Whole hours between the reminder and the start, e.g. 24 for "1 day before". */
export function reminderLeadHours(e: Timed, reminderDueAt: string): number {
  return Math.round((new Date(e.starts_at).getTime() - new Date(reminderDueAt).getTime()) / 3_600_000)
}

export type AgendaItem = { time: string; title: string }

/** Reads the agenda jsonb defensively: keeps only {time, title} string pairs. */
export function parseAgenda(value: unknown): AgendaItem[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((row: unknown) => {
    if (!row || typeof row !== 'object') return []
    const { time, title } = row as Record<string, unknown>
    return typeof time === 'string' && typeof title === 'string' ? [{ time, title }] : []
  })
}

export const ERROR_KEYS = [
  'not_signed_in',
  'event_not_open',
  'event_started',
  'event_full',
  'not_registered',
  'checkin_closed',
  'wrong_code',
  'forbidden',
  'not_found',
] as const

export type ErrorKey = (typeof ERROR_KEYS)[number] | 'duplicate' | 'generic'

/** Maps a Supabase error to a message key: our SQL raises snake_case messages; 23505 is a unique violation. */
export function errorKey(error: { message?: string; code?: string } | null | undefined): ErrorKey {
  if (!error) return 'generic'
  if (error.code === '23505') return 'duplicate'
  const known = ERROR_KEYS.find((k) => k === error.message)
  return known ?? 'generic'
}

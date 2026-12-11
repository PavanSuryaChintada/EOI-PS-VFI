import type { Enums } from '../shared/db.types'
import { TIME_ZONE } from '../shared/format'

// Event list filters live in the URL so a filtered list can be shared and survives a reload (FR-06).

export const CATEGORIES = [
  'welcome',
  'culture',
  'embassy_community',
  'university',
  'career',
  'innovation',
  'family_sports',
  'volunteering',
  'language_cafe',
] as const satisfies readonly Enums<'event_category'>[]
export const FORMATS = ['on_site', 'online', 'hybrid'] as const satisfies readonly Enums<'event_format'>[]
export const SITUATIONS = [
  'student',
  'researcher',
  'professional',
  'job_seeker',
  'partner',
  'family',
  'other',
] as const satisfies readonly Enums<'situation_kind'>[]
export const EVENT_LANGUAGES = ['en', 'sv', 'hi'] as const

/** The "city" value for events you can join online (online or hybrid). */
export const ONLINE = 'online'

export type EventFilters = {
  /** Municipality id or ONLINE. */
  city: string | null
  /** Local (Europe/Stockholm) dates, YYYY-MM-DD, inclusive. */
  from: string | null
  to: string | null
  category: Enums<'event_category'> | null
  language: (typeof EVENT_LANGUAGES)[number] | null
  format: Enums<'event_format'> | null
  audience: Enums<'situation_kind'> | null
  stepFree: boolean
  includePast: boolean
}

export const EMPTY_FILTERS: EventFilters = {
  city: null,
  from: null,
  to: null,
  category: null,
  language: null,
  format: null,
  audience: null,
  stepFree: false,
  includePast: false,
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const CITY_RE = /^[a-z0-9_-]{1,60}$/

function oneOf<T extends string>(list: readonly T[], value: string | null): T | null {
  return list.find((v) => v === value) ?? null
}

/** Reads filters from the URL. Unknown or malformed values are ignored, never sent to the database. */
export function parseFilters(params: URLSearchParams): EventFilters {
  const date = (k: string) => {
    const v = params.get(k)
    return v && DATE_RE.test(v) && !Number.isNaN(Date.parse(v)) ? v : null
  }
  const city = params.get('city')
  return {
    city: city && CITY_RE.test(city) ? city : null,
    from: date('from'),
    to: date('to'),
    category: oneOf(CATEGORIES, params.get('category')),
    language: oneOf(EVENT_LANGUAGES, params.get('lang')),
    format: oneOf(FORMATS, params.get('format')),
    audience: oneOf(SITUATIONS, params.get('for')),
    stepFree: params.get('stepfree') === '1',
    includePast: params.get('past') === '1',
  }
}

/** Writes only the filters that differ from the defaults, in a stable order. */
export function serializeFilters(f: EventFilters): URLSearchParams {
  const p = new URLSearchParams()
  const pairs: [string, string | null][] = [
    ['city', f.city],
    ['from', f.from],
    ['to', f.to],
    ['category', f.category],
    ['lang', f.language],
    ['format', f.format],
    ['for', f.audience],
    ['stepfree', f.stepFree ? '1' : null],
    ['past', f.includePast ? '1' : null],
  ]
  for (const [k, v] of pairs) if (v) p.set(k, v)
  return p
}

/** How many filters are set (for the "Filters (2)" button on mobile). */
export function activeFilterCount(f: EventFilters): number {
  return Object.entries(f).filter(([k, v]) => v !== EMPTY_FILTERS[k as keyof EventFilters]).length
}

/** Minutes Europe/Stockholm is ahead of UTC at the given instant (60 or 120). */
function zoneOffsetMinutes(ms: number): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(ms))
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return (Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'), n('second')) - ms) / 60_000
}

/** Start of a local Stockholm day as a UTC ISO string; `addDays` moves to a later day. */
export function stockholmDayStart(ymd: string, addDays = 0): string {
  const [y = 0, m = 1, d = 1] = ymd.split('-').map(Number)
  const utcMidnight = Date.UTC(y, m - 1, d + addDays)
  return new Date(utcMidnight - zoneOffsetMinutes(utcMidnight) * 60_000).toISOString()
}

/** The subset of the Supabase query builder the filters use (method syntax keeps it assignable). */
export interface FilterableQuery<Q> {
  eq(column: string, value: string | boolean): Q
  neq(column: string, value: string): Q
  gte(column: string, value: string): Q
  lt(column: string, value: string): Q
  contains(column: string, value: string[]): Q
  or(filters: string): Q
}

/** Adds the filters to an events query. Always: approved events only; upcoming only unless includePast. */
export function applyFilters<Q extends FilterableQuery<Q>>(query: Q, f: EventFilters, now: Date = new Date()): Q {
  let q = query.eq('status', 'approved')
  if (!f.includePast) q = q.gte('ends_at', now.toISOString())
  if (f.city === ONLINE) q = q.neq('format', 'on_site')
  else if (f.city) q = q.eq('municipality_id', f.city)
  if (f.from) q = q.gte('starts_at', stockholmDayStart(f.from))
  if (f.to) q = q.lt('starts_at', stockholmDayStart(f.to, 1))
  if (f.category) q = q.eq('category', f.category)
  if (f.language) q = q.contains('languages', [f.language])
  if (f.format) q = q.eq('format', f.format)
  // Empty audience means "everyone".
  if (f.audience) q = q.or(`audience.eq.{},audience.cs.{${f.audience}}`)
  if (f.stepFree) q = q.eq('step_free', true)
  return q
}

// ---------- Pagination (also used by the groups list) ----------
export const PAGE_SIZE = 9

/** `?page=n` from the URL; anything missing or invalid is page 1. */
export function parsePage(params: URLSearchParams): number {
  const n = Number(params.get('page'))
  return Number.isInteger(n) && n > 1 ? Math.min(n, 10_000) : 1
}

/** Inclusive row range for Supabase `.range(from, to)`. */
export function pageRange(page: number, size = PAGE_SIZE): [number, number] {
  return [(page - 1) * size, page * size - 1]
}

export function pageCount(total: number, size = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / size))
}

/** The URL search for another page of the same list; page 1 drops the parameter. */
export function withPage(params: URLSearchParams, page: number): string {
  const p = new URLSearchParams(params)
  if (page > 1) p.set('page', String(page))
  else p.delete('page')
  const s = p.toString()
  return s ? `?${s}` : ''
}

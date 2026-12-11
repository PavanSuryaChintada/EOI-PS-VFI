// Pure logic for the administrator and super admin consoles (BUILD_CONTRACT §2).
import type { Json } from '../shared/db.types'
import type { Lang } from '../shared/i18n'
import { TIME_ZONE } from '../shared/format'

// ---------- Impact dashboard (platform_metrics) ----------

export const METRIC_KEYS = [
  'users',
  'users_onboarded',
  'users_with_progress',
  'tasks_completed',
  'median_minutes_to_first_task',
  'saved_items',
  'registrations',
  'checked_in',
  'past_registrations',
  'past_checked_in',
  'repeat_attendees',
  'feedback_count',
  'avg_rating',
  'group_members',
  'events_approved_upcoming',
  'events_pending',
  'organisers_pending',
  'reports_open',
  'sources_stale',
  'sources_total',
] as const

export type MetricKey = (typeof METRIC_KEYS)[number]
/** null = no data yet (e.g. no feedback, so no average). */
export type Metrics = Record<MetricKey, number | null>

/** Reads platform_metrics() JSON. Missing or non-numeric values become null; numeric strings are accepted. */
export function readMetrics(json: Json | null | undefined): Metrics {
  const obj = json && typeof json === 'object' && !Array.isArray(json) ? json : {}
  const out = {} as Metrics
  for (const k of METRIC_KEYS) {
    const v = obj[k]
    const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN
    out[k] = Number.isFinite(n) ? n : null
  }
  return out
}

/** Whole-number percentage of part in whole, or null when either is unknown or whole is 0. */
export function percent(part: number | null, whole: number | null): number | null {
  if (part === null || whole === null || whole <= 0) return null
  return Math.round((part / whole) * 100)
}

const LOCALES: Record<Lang, string> = { en: 'en-GB', sv: 'sv-SE', hi: 'hi-IN' }

/** Locale number with at most one decimal ("4.5", "4,5" in Swedish). */
export function formatNumber(n: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALES[lang], { maximumFractionDigits: 1 }).format(n)
}

// ---------- Audit log ----------

export type Change = { field: string; from: string | null; to: string | null }

/** Readable text for one JSON value: strings as-is, null/empty as null, the rest as compact JSON. */
export function valueText(v: Json | undefined): string | null {
  if (v === null || v === undefined || v === '') return null
  if (typeof v === 'string') return v
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  return JSON.stringify(v)
}

function isObject(v: Json | undefined): v is { [key: string]: Json | undefined } {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

/**
 * audit_change() details → "field: from → to" rows.
 * UPDATE stores { col: { from, to } }; INSERT stores { new: row }; DELETE stores { old: row }.
 */
export function auditChanges(details: Json | null | undefined): Change[] {
  if (!isObject(details)) return []
  const row = (r: Json | undefined, side: 'from' | 'to') =>
    isObject(r)
      ? Object.entries(r)
          .filter(([k, v]) => !['created_at', 'updated_at'].includes(k) && valueText(v) !== null)
          .map(([field, v]) => ({ field, from: side === 'from' ? valueText(v) : null, to: side === 'to' ? valueText(v) : null }))
      : []
  const keys = Object.keys(details)
  if (keys.length === 1 && keys[0] === 'new') return row(details.new, 'to')
  if (keys.length === 1 && keys[0] === 'old') return row(details.old, 'from')
  return Object.entries(details).map(([field, v]) =>
    isObject(v) && ('from' in v || 'to' in v)
      ? { field, from: valueText(v.from), to: valueText(v.to) }
      : { field, from: null, to: valueText(v) },
  )
}

// ---------- Information base ----------

export const SLUG_PATTERN = /^[a-z0-9-]+$/

export type InfoDraft = {
  areaId: string
  slug: string
  title: Record<Lang, string>
  summary: Record<Lang, string>
}

export type InfoError = 'areaRequired' | 'slugInvalid' | 'titleRequired' | 'summaryRequired'

/** English title and summary are required (the database falls back to English); slug is lowercase-with-dashes. */
export function validateInfoItem(d: InfoDraft): Partial<Record<'area' | 'slug' | 'title' | 'summary', InfoError>> {
  const errors: Partial<Record<'area' | 'slug' | 'title' | 'summary', InfoError>> = {}
  if (!d.areaId) errors.area = 'areaRequired'
  if (!SLUG_PATTERN.test(d.slug.trim())) errors.slug = 'slugInvalid'
  if (!d.title.en.trim()) errors.title = 'titleRequired'
  if (!d.summary.en.trim()) errors.summary = 'summaryRequired'
  return errors
}

/** Matches the database check on info_sources.url. */
export function isHttpsUrl(url: string): boolean {
  try {
    return /^https:\/\//.test(url.trim()) && new URL(url.trim()).hostname.includes('.')
  } catch {
    return false
  }
}

/** Localized text JSON with empty languages left out ({ en } always present). */
export function toLocalized(values: Record<Lang, string>): { en: string; sv?: string; hi?: string } {
  const out: { en: string; sv?: string; hi?: string } = { en: values.en.trim() }
  if (values.sv.trim()) out.sv = values.sv.trim()
  if (values.hi.trim()) out.hi = values.hi.trim()
  return out
}

/** "One step per line" text → trimmed, non-empty steps. */
export function linesToSteps(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
}

/** Steps JSON { en: [], sv?: [], hi?: [] } with empty languages left out. */
export function toSteps(texts: Record<Lang, string>): { en: string[]; sv?: string[]; hi?: string[] } {
  const out: { en: string[]; sv?: string[]; hi?: string[] } = { en: linesToSteps(texts.en) }
  const sv = linesToSteps(texts.sv)
  const hi = linesToSteps(texts.hi)
  if (sv.length) out.sv = sv
  if (hi.length) out.hi = hi
  return out
}

/** Today's date (YYYY-MM-DD) in Sweden, for info_sources.last_checked. */
export function todayInSweden(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

/** The earliest ISO date in a list, or null. */
export function oldestDate(dates: string[]): string | null {
  return dates.length ? dates.reduce((a, b) => (b < a ? b : a)) : null
}

// ---------- Settings ----------

export const SETTING_LIMITS = {
  stale_after_days: { min: 1, max: 365 },
  reminder_lead_hours: { min: 1, max: 168 },
} as const

export type SettingKey = keyof typeof SETTING_LIMITS

/** A whole number inside the setting's range, or null. */
export function parseSetting(key: SettingKey, raw: string): number | null {
  const { min, max } = SETTING_LIMITS[key]
  if (!/^\d+$/.test(raw.trim())) return null
  const n = Number(raw)
  return n >= min && n <= max ? n : null
}

// ---------- Analytics JSON (admin_analytics, content_metrics, system_overview) ----------

export type JsonRecord = { [key: string]: Json | undefined }

/** The object at `key`, or {} (RPC JSON is untyped: narrow, never assume). */
export function recordAt(json: Json | null | undefined, key?: string): JsonRecord {
  const v = key === undefined ? json : json && typeof json === 'object' && !Array.isArray(json) ? json[key] : undefined
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
}

/** The list of objects at `key`, or []. */
export function listAt(json: Json | null | undefined, key: string): JsonRecord[] {
  const v = recordAt(json)[key]
  return Array.isArray(v) ? v.filter((x): x is JsonRecord => !!x && typeof x === 'object' && !Array.isArray(x)) : []
}

/** A number from JSON (numbers or numeric strings), else 0. */
export function numAt(r: JsonRecord, key: string): number {
  const v = r[key]
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN
  return Number.isFinite(n) ? n : 0
}

/** [{ key, count }] lists → { key, value } pairs. */
export function keyCounts(json: Json | null | undefined, key: string, valueKey = 'count'): { key: string; value: number }[] {
  return listAt(json, key).map((r) => ({ key: String(r.key ?? ''), value: numAt(r, valueKey) }))
}

/** "16 Nov" style label for a date (YYYY-MM-DD), in Swedish time. */
export function shortDay(isoDate: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], { day: 'numeric', month: 'short', timeZone: TIME_ZONE })
    .format(new Date(`${isoDate}T12:00:00Z`))
    .replace('.', '')
}

// ---------- Role invitations ----------

export type InvitationStatus = 'open' | 'accepted' | 'expired' | 'revoked'

export function invitationStatus(
  inv: { accepted_at: string | null; revoked_at: string | null; expires_at: string },
  now: Date = new Date(),
): InvitationStatus {
  if (inv.revoked_at) return 'revoked'
  if (inv.accepted_at) return 'accepted'
  return new Date(inv.expires_at) <= now ? 'expired' : 'open'
}

/** mailto: link with an encoded subject and body (opens the person's own email program). */
export function mailtoLink(email: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/** Translated label for a DB key, or the key itself when the map has no entry. */
export function labelOf(names: object, key: string): string {
  const v = (names as Record<string, unknown>)[key]
  return typeof v === 'string' ? v : key
}

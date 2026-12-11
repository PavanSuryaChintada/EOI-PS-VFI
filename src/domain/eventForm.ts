// Organiser event form: values, validation and the row sent to the database (FR-12, TC-10).
// Dates and times are typed in Swedish local time and stored as UTC.
import type { Enums, Tables, TablesInsert } from '../shared/db.types'
import { TIME_ZONE } from '../shared/format'

export type EventStatus = Enums<'event_status'>
export type AgendaRow = { time: string; title: string }

export type EventFormValues = {
  title: string
  summary: string
  description: string
  agenda: AgendaRow[]
  category: Enums<'event_category'> | ''
  format: Enums<'event_format'>
  municipalityId: string
  venue: string
  address: string
  onlineUrl: string
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  capacity: string
  languages: string[]
  audience: Enums<'situation_kind'>[]
  stepFree: boolean
  accessibilityNotes: string
  preparation: string
  priceNote: string
  externalTicketUrl: string
  networkingEnabled: boolean
}

export const EMPTY_EVENT_FORM: EventFormValues = {
  title: '',
  summary: '',
  description: '',
  agenda: [{ time: '', title: '' }],
  category: '',
  format: 'on_site',
  municipalityId: '',
  venue: '',
  address: '',
  onlineUrl: '',
  startDate: '',
  startTime: '',
  endDate: '',
  endTime: '',
  capacity: '',
  languages: ['en'],
  audience: [],
  stepFree: false,
  accessibilityNotes: '',
  preparation: '',
  priceNote: '',
  externalTicketUrl: '',
  networkingEnabled: true,
}

// ---------- Time zone ----------

const PARTS = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

function stockholmParts(ms: number): Record<string, number> {
  return Object.fromEntries(PARTS.formatToParts(new Date(ms)).filter((p) => p.type !== 'literal').map((p) => [p.type, Number(p.value)]))
}

/** Minutes Stockholm is ahead of UTC at instant `ms` (60 in winter, 120 in summer). */
function offsetMinutes(ms: number): number {
  const p = stockholmParts(ms)
  const asUtc = Date.UTC(p.year ?? 0, (p.month ?? 1) - 1, p.day, p.hour, p.minute, p.second)
  return Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 60_000)
}

/** "18:00" or "18.00" → "18:00"; null when it is not a 24-hour time. */
export function normaliseTime(value: string): string | null {
  const m = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/.exec(value.trim())
  return m ? `${(m[1] ?? '').padStart(2, '0')}:${m[2]}` : null
}

/** Swedish local date ("2027-01-01") + time ("18:00") → ISO UTC, correct across daylight saving. Null if invalid. */
export function stockholmToIso(date: string, time: string): string | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  const t = normaliseTime(time)
  if (!d || !t) return null
  const [h, mi] = t.split(':').map(Number)
  const guess = Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]), h, mi)
  if (Number.isNaN(guess)) return null
  // The offset depends on the instant, so check it again at the first answer (DST change days).
  const first = guess - offsetMinutes(guess) * 60_000
  return new Date(guess - offsetMinutes(first) * 60_000).toISOString()
}

/** ISO instant → Swedish local { date: "YYYY-MM-DD", time: "HH:MM" } for the form fields. */
export function isoToStockholm(iso: string): { date: string; time: string } {
  const p = stockholmParts(new Date(iso).getTime())
  const two = (n: number | undefined) => String(n ?? 0).padStart(2, '0')
  return { date: `${p.year}-${two(p.month)}-${two(p.day)}`, time: `${two(p.hour)}:${two(p.minute)}` }
}

// ---------- Validation ----------

export function isHttpsUrl(value: string): boolean {
  try {
    const u = new URL(value.trim())
    return u.protocol === 'https:' && u.hostname.includes('.')
  } catch {
    return false
  }
}

export type EventField =
  | 'title'
  | 'summary'
  | 'category'
  | 'municipalityId'
  | 'venue'
  | 'onlineUrl'
  | 'startDate'
  | 'startTime'
  | 'endDate'
  | 'endTime'
  | 'capacity'
  | 'languages'
  | 'externalTicketUrl'

export type EventErrorKey =
  | 'titleRequired'
  | 'titleShort'
  | 'summaryRequired'
  | 'categoryRequired'
  | 'municipalityRequired'
  | 'venueRequired'
  | 'onlineUrlRequired'
  | 'httpsUrl'
  | 'dateRequired'
  | 'timeInvalid'
  | 'startInPast'
  | 'endBeforeStart'
  | 'capacityInvalid'
  | 'capacityBelowRegistered'
  | 'languagesRequired'

/** Field order on the screen; the error summary lists errors in this order. */
export const EVENT_FIELDS: EventField[] = [
  'title',
  'summary',
  'category',
  'municipalityId',
  'venue',
  'onlineUrl',
  'startDate',
  'startTime',
  'endDate',
  'endTime',
  'capacity',
  'languages',
  'externalTicketUrl',
]

export type EventErrors = Partial<Record<EventField, EventErrorKey>>

export const MAX_CAPACITY = 100_000

/** Pure validation. `registeredCount` is set when editing; new events must start in the future. */
export function validateEventForm(
  v: EventFormValues,
  opts: { isNew: boolean; now: Date; registeredCount?: number },
): EventErrors {
  const e: EventErrors = {}
  const title = v.title.trim()
  if (!title) e.title = 'titleRequired'
  else if (title.length < 3) e.title = 'titleShort'
  if (!v.summary.trim()) e.summary = 'summaryRequired'
  if (!v.category) e.category = 'categoryRequired'

  const onSite = v.format !== 'online'
  const online = v.format !== 'on_site'
  if (onSite && !v.municipalityId) e.municipalityId = 'municipalityRequired'
  if (onSite && !v.venue.trim()) e.venue = 'venueRequired'
  if (online && !v.onlineUrl.trim()) e.onlineUrl = 'onlineUrlRequired'
  else if (online && !isHttpsUrl(v.onlineUrl)) e.onlineUrl = 'httpsUrl'

  if (!v.startDate) e.startDate = 'dateRequired'
  if (!normaliseTime(v.startTime)) e.startTime = 'timeInvalid'
  if (!v.endDate) e.endDate = 'dateRequired'
  if (!normaliseTime(v.endTime)) e.endTime = 'timeInvalid'
  const starts = stockholmToIso(v.startDate, v.startTime)
  const ends = stockholmToIso(v.endDate, v.endTime)
  if (starts && opts.isNew && new Date(starts) <= opts.now) e.startDate = 'startInPast'
  if (starts && ends && new Date(ends) <= new Date(starts)) e.endDate = 'endBeforeStart'

  const capacity = Number(v.capacity)
  if (!/^\d+$/.test(v.capacity.trim()) || capacity < 1 || capacity > MAX_CAPACITY) e.capacity = 'capacityInvalid'
  else if (opts.registeredCount && capacity < opts.registeredCount) e.capacity = 'capacityBelowRegistered'

  if (!v.languages.length) e.languages = 'languagesRequired'
  if (v.externalTicketUrl.trim() && !isHttpsUrl(v.externalTicketUrl)) e.externalTicketUrl = 'httpsUrl'
  return e
}

// ---------- Save ----------

/** Organisers save draft or pending only. Editing an approved event always sends it back for review. */
export function saveStatus(current: EventStatus | null, intent: 'submit' | 'draft'): 'pending' | 'draft' {
  return intent === 'submit' || current === 'approved' ? 'pending' : 'draft'
}

export type EventPayload = Omit<TablesInsert<'events'>, 'organiser_id'>

const orNull = (s: string) => s.trim() || null

/** The row for insert/update. Call only after validateEventForm returned no errors. */
export function toEventPayload(v: EventFormValues, status: 'pending' | 'draft'): EventPayload {
  const onSite = v.format !== 'online'
  const online = v.format !== 'on_site'
  return {
    title: v.title.trim(),
    summary: v.summary.trim(),
    description: v.description.trim(),
    agenda: v.agenda.filter((r) => r.title.trim()).map((r) => ({ time: r.time.trim(), title: r.title.trim() })),
    category: v.category || 'welcome',
    format: v.format,
    municipality_id: onSite ? v.municipalityId || null : null,
    venue: onSite ? orNull(v.venue) : null,
    address: onSite ? orNull(v.address) : null,
    online_url: online ? orNull(v.onlineUrl) : null,
    starts_at: stockholmToIso(v.startDate, v.startTime) ?? '',
    ends_at: stockholmToIso(v.endDate, v.endTime) ?? '',
    capacity: Number(v.capacity),
    languages: v.languages,
    audience: v.audience,
    step_free: v.stepFree,
    accessibility_notes: orNull(v.accessibilityNotes),
    preparation: orNull(v.preparation),
    price_note: orNull(v.priceNote),
    external_ticket_url: orNull(v.externalTicketUrl),
    networking_enabled: v.networkingEnabled,
    status,
  }
}

function agendaRows(value: unknown): AgendaRow[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((r: unknown) => {
    if (!r || typeof r !== 'object') return []
    const { time, title } = r as Record<string, unknown>
    return typeof title === 'string' ? [{ time: typeof time === 'string' ? time : '', title }] : []
  })
}

/** An existing event row → form values (edit). */
export function fromEvent(e: Tables<'events'>): EventFormValues {
  const start = isoToStockholm(e.starts_at)
  const end = isoToStockholm(e.ends_at)
  const agenda = agendaRows(e.agenda)
  return {
    title: e.title,
    summary: e.summary,
    description: e.description,
    agenda: agenda.length ? agenda : [{ time: '', title: '' }],
    category: e.category,
    format: e.format,
    municipalityId: e.municipality_id ?? '',
    venue: e.venue ?? '',
    address: e.address ?? '',
    onlineUrl: e.online_url ?? '',
    startDate: start.date,
    startTime: start.time,
    endDate: end.date,
    endTime: end.time,
    capacity: String(e.capacity),
    languages: e.languages,
    audience: e.audience,
    stepFree: e.step_free,
    accessibilityNotes: e.accessibility_notes ?? '',
    preparation: e.preparation ?? '',
    priceNote: e.price_note ?? '',
    externalTicketUrl: e.external_ticket_url ?? '',
    networkingEnabled: e.networking_enabled,
  }
}

/** Moves agenda row `i` by `delta` (-1 up, +1 down). Out-of-range moves return the list unchanged. */
export function moveRow<T>(rows: T[], i: number, delta: -1 | 1): T[] {
  const j = i + delta
  if (j < 0 || j >= rows.length) return rows
  const next = [...rows]
  ;[next[i], next[j]] = [next[j] as T, next[i] as T]
  return next
}

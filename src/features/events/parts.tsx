import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Clock, ExternalLink as ExternalIcon, Flag, Languages, MapPin, Monitor, Users } from 'lucide-react'
import type { Enums, Tables } from '../../shared/db.types'
import { formatDate, formatDateTime, formatTime } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { categoryImage } from '../../shared/media'
import { common } from '../../shared/strings'
import { supabase } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Badge, Banner, Button, Checkbox, DateBlock, TextArea } from '../../shared/ui'
import { useSession } from '../../state/session'
import { useUi } from '../../state/ui'
import { availability, seatsLeft } from '../../domain/events'
import { languageList, useErrorText, type EventRow, type Resource } from './api'
import { strings } from './strings'

/** A link that opens in a new tab and says so to screen readers. */
export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  const t = useStrings(strings)
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="ext-link">
      {children}
      <ExternalIcon aria-hidden size={16} />
      <span className="visually-hidden"> {t.newTab}</span>
    </a>
  )
}

/** Seats left, "Few seats left (2)" or "Full": text first, the icon only supports it. */
export function SeatsLabel({ event }: { event: Pick<EventRow, 'capacity' | 'registered_count'> }) {
  const t = useStrings(strings)
  const left = seatsLeft(event)
  const state = availability(event)
  const text = state === 'full' ? t.card.full : state === 'few' ? fmt(t.card.few, { count: left }) : left === 1 ? t.card.oneSeat : fmt(t.card.seatsLeft, { count: left })
  return (
    <span className={`seats seats--${state}`}>
      <Users aria-hidden size={16} />
      {text}
    </span>
  )
}

export function OrganiserLine({ organiser }: { organiser: EventRow['organisers'] }) {
  if (!organiser) return null
  return (
    <span className="organiser-line">
      <span>{organiser.name}</span>
      {organiser.status === 'approved' && <Badge kind="verified" />}
    </span>
  )
}

/** Listing card (05 §3): photo, date, title, time, place, languages, seats, organiser with Verified. */
export function EventCard({ event, headingLevel = 3 }: { event: EventRow; headingLevel?: 2 | 3 }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const image = categoryImage(event.category)
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  const place = event.format === 'online' ? t.card.online : (event.venue ?? '')
  return (
    <li className="card card--link event-card">
      {image && (
        <img className="event-card__img" src={image.src} width={image.width} height={image.height} alt={image.alt[lang]} loading="lazy" />
      )}
      <div className="event-card__body">
        <DateBlock iso={event.starts_at} />
        <div className="event-card__text">
          <p className="event-card__category">{c.category[event.category]}</p>
          <Heading className="event-card__title">
            <Link to={`/events/${event.id}`}>{event.title}</Link>
          </Heading>
          <ul className="event-row__meta event-card__meta">
            <li>
              <Clock aria-hidden size={16} />
              <span className="visually-hidden">{formatDate(event.starts_at, lang)}, </span>
              {formatTime(event.starts_at, lang)}–{formatTime(event.ends_at, lang)}
            </li>
            <li>
              {event.format === 'online' ? <Monitor aria-hidden size={16} /> : <MapPin aria-hidden size={16} />}
              {place}
              {event.format === 'hybrid' && ` · ${c.format.hybrid}`}
            </li>
            <li>
              <Languages aria-hidden size={16} />
              {languageList(event.languages, t.languageNames)}
            </li>
            <li>
              <SeatsLabel event={event} />
            </li>
          </ul>
          <p className="event-card__org">
            <span className="visually-hidden">{t.card.organiser}: </span>
            <OrganiserLine organiser={event.organisers} />
          </p>
        </div>
      </div>
    </li>
  )
}

export function UpdatesList({ updates }: { updates: Tables<'event_updates'>[] }) {
  const lang = useUi((s) => s.lang)
  return (
    <ol className="updates">
      {updates.map((u) => (
        <li key={u.id}>
          <time dateTime={u.created_at}>{formatDateTime(u.created_at, lang)}</time>
          <p>{u.body}</p>
        </li>
      ))}
    </ol>
  )
}

export function ResourceList({ resources }: { resources: Resource[] }) {
  const t = useStrings(strings)
  return (
    <ul className="resource-list">
      {resources.map((r) => (
        <li key={r.id}>
          <Badge kind="neutral">{t.resourceKind[r.kind]}</Badge>
          <ExternalLink href={r.url}>{r.title}</ExternalLink>
        </li>
      ))}
    </ul>
  )
}

/** "Report" for signed-in users: a short reason goes to the moderation queue (FR-15). */
export function ReportForm({ targetType, targetId, label }: { targetType: Enums<'report_target'>; targetId: string; label: string }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const errorText = useErrorText()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)
  const signedIn = useSession((s) => s.role !== 'guest')
  if (!signedIn) return null
  if (state === 'sent') return <p role="status" className="report-sent">{t.report.sent}</p>
  if (!open)
    return (
      <Button variant="text" className="report-open" onClick={() => setOpen(true)}>
        <Flag aria-hidden size={16} />
        {label}
      </Button>
    )

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!reason.trim()) return setError(c.errors.required)
    setState('busy')
    const res = await supabase.from('reports').insert({ target_type: targetType, target_id: targetId, reason: reason.trim() })
    if (res.error) {
      setState('idle')
      setError(errorText(res.error))
    } else setState('sent')
  }

  return (
    <form className="report-form" onSubmit={submit} noValidate>
      <TextArea label={t.report.reason} help={t.report.reasonHelp} error={error ?? undefined} value={reason} maxLength={1000} rows={3} onChange={(e) => setReason(e.target.value)} />
      <div className="btn-row">
        <Button type="submit" disabled={state === 'busy'}>
          {t.report.send}
        </Button>
        <Button variant="text" onClick={() => setOpen(false)}>
          {c.actions.cancel}
        </Button>
      </div>
    </form>
  )
}

/** People who agreed to connect (mutual consent is enforced by event_attendees()). */
export function AttendeeList({ eventId, refreshKey, title }: { eventId: string; refreshKey: unknown; title: string }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const q = useQuery(async () => {
    const res = await supabase.rpc('event_attendees', { p_event: eventId })
    if (res.error) throw new Error(res.error.message)
    return res.data
  }, [eventId, refreshKey])
  return (
    <div className="attendees">
      <h3>{title}</h3>
      {q.error ? (
        <p>{t.errors.generic}</p>
      ) : !q.data ? null : q.data.length === 0 ? (
        <p className="text-muted">{t.networking.empty}</p>
      ) : (
        <ul className="attendee-list">
          {q.data.map((a, i) => (
            <li key={`${a.display_name}-${i}`}>
              <strong>{a.display_name}</strong>
              {a.situation && <span className="text-muted"> · {c.situation[a.situation]}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Consent checkbox for one event plus the mutual-consent attendee list (FR-16, TC-12). */
export function Networking({ eventId, optedIn, onChange }: { eventId: string; optedIn: boolean; onChange: () => void }) {
  const t = useStrings(strings)
  const errorText = useErrorText()
  const profileOptIn = useSession((s) => s.profile?.networking_opt_in ?? false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggle = async (next: boolean) => {
    setBusy(true)
    setError(null)
    const res = await supabase.rpc('set_event_networking', { p_event: eventId, p_opt_in: next })
    setBusy(false)
    if (res.error) setError(errorText(res.error))
    else onChange()
  }

  return (
    <section className="networking" aria-labelledby={`net-${eventId}`}>
      <h2 id={`net-${eventId}`}>{t.networking.title}</h2>
      <p>{t.networking.intro}</p>
      <Checkbox label={t.networking.consent} help={t.networking.consentHelp} checked={optedIn} disabled={busy} onChange={(e) => void toggle(e.target.checked)} />
      {error && <Banner tone="error">{error}</Banner>}
      {!profileOptIn && (
        <Banner tone="info">
          {t.networking.profileOff} <Link to="/account">{t.networking.accountLink}</Link>
        </Banner>
      )}
      {optedIn && <AttendeeList eventId={eventId} refreshKey={optedIn} title={t.networking.listTitle} />}
      {!optedIn && <p className="text-muted">{t.networking.empty}</p>}
    </section>
  )
}

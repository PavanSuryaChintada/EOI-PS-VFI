import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CalendarPlus } from 'lucide-react'
import { formatDate, formatDateTime, formatTime, TIME_ZONE_LABEL } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { categoryImage } from '../../shared/media'
import { common } from '../../shared/strings'
import { supabase } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Banner, Breadcrumbs, Button, DataTable, ErrorState, LinkButton, Loading, PageHeader } from '../../shared/ui'
import { useSession } from '../../state/session'
import { useUi } from '../../state/ui'
import { availability, hasStarted, isLive, isPast, parseAgenda, reminderLeadHours, seatsLeft } from '../../domain/events'
import { buildIcs, icsFileName } from '../../domain/ics'
import { directionsUrl, fetchEvent, fetchRegistration, fetchResources, fetchUpdates, languageList, useErrorText, type EventRow } from './api'
import { ExternalLink, Networking, OrganiserLine, ReportForm, ResourceList, UpdatesList } from './parts'
import { strings } from './strings'
import './events.css'

function downloadIcs(e: EventRow, onlineLabel: string) {
  const location = e.format === 'online' ? onlineLabel : [e.venue, e.address].filter(Boolean).join(', ')
  const ics = buildIcs({
    id: e.id,
    title: e.title,
    startsAt: e.starts_at,
    endsAt: e.ends_at,
    description: e.summary,
    location,
    url: `${window.location.origin}/events/${e.id}`,
  })
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = icsFileName(e.title)
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

type Mine = { registered: boolean; checkedIn: boolean; networkingOptIn: boolean; reminderDueAt: string | null }

/** The one primary action: Register (or sign in to register), then calendar and cancel (FR-08, FR-09). */
function RegisterBox({ event, mine, onChanged }: { event: EventRow; mine: Mine | null; onChanged: () => void }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const role = useSession((s) => s.role)
  const sessionLoading = useSession((s) => s.loading)
  const errorText = useErrorText()
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const call = async (fn: 'register_for_event' | 'cancel_registration') => {
    setBusy(true)
    setError(null)
    setNotice(null)
    const res = await supabase.rpc(fn, { p_event: event.id })
    setBusy(false)
    setConfirming(false)
    if (res.error) return setError(errorText(res.error))
    if (fn === 'cancel_registration') setNotice(t.detail.cancelledDone)
    onChanged()
  }

  if (event.status === 'cancelled') return null
  if (sessionLoading || (role !== 'guest' && !mine)) return <Loading />

  const errorBanner = error && <Banner tone="error">{error}</Banner>

  if (mine?.registered) {
    const due = mine.reminderDueAt
    const reminder =
      due && !hasStarted(event) ? fmt(reminderLeadHours(event, due) === 24 ? t.detail.reminderDayBefore : t.detail.reminderAt, { when: formatDateTime(due, lang) }) : null
    return (
      <div className="register-box">
        <Banner tone="success" title={t.detail.registered}>
          {reminder && (
            <p>
              {reminder} {t.detail.reminderHint}
            </p>
          )}
        </Banner>
        {errorBanner}
        {!isPast(event) && (
          <div className="btn-row">
            <Button onClick={() => downloadIcs(event, c.format.online)}>
              <CalendarPlus aria-hidden size={18} />
              {t.detail.addToCalendar}
            </Button>
            {!hasStarted(event) && !confirming && (
              <Button variant="text" onClick={() => setConfirming(true)}>
                {t.detail.cancelRegistration}
              </Button>
            )}
          </div>
        )}
        {confirming && (
          <div className="confirm-box" role="group" aria-labelledby="confirm-cancel">
            <p id="confirm-cancel">{t.detail.confirmCancel}</p>
            <div className="btn-row">
              <Button variant="danger" disabled={busy} onClick={() => void call('cancel_registration')}>
                {t.detail.confirmYes}
              </Button>
              <Button variant="text" onClick={() => setConfirming(false)}>
                {t.detail.confirmNo}
              </Button>
            </div>
          </div>
        )}
      </div>
    )
  }

  if (role === 'guest')
    return (
      <div className="register-box">
        <LinkButton variant="primary" to={`/sign-in?next=${encodeURIComponent(`/events/${event.id}`)}`}>
          {t.detail.signInToRegister}
        </LinkButton>
        <p className="text-small text-muted">{t.detail.signInNote}</p>
      </div>
    )

  if (hasStarted(event)) return <p className="register-box">{t.detail.closed}</p>

  const full = availability(event) === 'full'
  return (
    <div className="register-box">
      {notice && <Banner tone="info">{notice}</Banner>}
      {errorBanner}
      <Button variant="primary" className="register-box__button" disabled={full || busy} aria-describedby={full ? 'event-full' : undefined} onClick={() => void call('register_for_event')}>
        {t.detail.register}
      </Button>
      {full && (
        <p id="event-full" className="register-box__full">
          {t.detail.full}
        </p>
      )}
    </div>
  )
}

export default function EventDetailPage() {
  const { id = '' } = useParams()
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const userId = useSession((s) => s.user?.id)

  const event = useQuery(() => fetchEvent(id), [id])
  const mine = useQuery(async (): Promise<Mine | null> => {
    if (!userId) return null
    const [registration, reminder] = await Promise.all([
      fetchRegistration(id, userId),
      supabase.from('notifications').select('due_at').eq('user_id', userId).eq('event_id', id).eq('kind', 'reminder').limit(1).maybeSingle(),
    ])
    return {
      registered: registration?.status === 'registered',
      checkedIn: !!registration?.checked_in_at,
      networkingOptIn: registration?.networking_opt_in ?? false,
      reminderDueAt: reminder.data?.due_at ?? null,
    }
  }, [id, userId])
  const updates = useQuery(() => fetchUpdates(id), [id])
  const resources = useQuery(() => fetchResources([id]), [id])

  if (event.error) return <ErrorState onRetry={event.reload} />
  if (!event.data) {
    if (event.loading) return <Loading />
    return (
      <>
        <Breadcrumbs items={[{ label: c.nav.events, to: '/events' }, { label: t.detail.notFoundTitle }]} />
        <PageHeader title={t.detail.notFoundTitle} lede={t.detail.notFoundBody} />
        <p>
          <Link to="/events">{t.detail.backToEvents}</Link>
        </p>
      </>
    )
  }

  const e = event.data
  const m = mine.data ?? null
  const registered = !!m?.registered
  const past = isPast(e)
  const image = categoryImage(e.category)
  const agenda = parseAgenda(e.agenda)
  const description = e.description.split(/\n{2,}/).filter((p) => p.trim())
  const refresh = () => {
    event.reload()
    mine.reload()
  }

  return (
    <>
      <Breadcrumbs items={[{ label: c.nav.events, to: '/events' }, { label: e.title }]} />
      <PageHeader title={e.title} meta={`${c.category[e.category]} · ${c.format[e.format]}`} lede={e.summary} />
      <div className="split event-detail">
        <aside className="panel event-panel" aria-label={t.detail.register}>
          <dl className="facts">
            <div>
              <dt>{t.detail.when}</dt>
              <dd>
                {formatDate(e.starts_at, lang)}
                <br />
                {formatTime(e.starts_at, lang)}–{formatTime(e.ends_at, lang)}
                <span className="facts__note">{fmt(c.timeZoneNote, { zone: TIME_ZONE_LABEL })}</span>
              </dd>
            </div>
            <div>
              <dt>{t.detail.where}</dt>
              <dd>
                {e.format !== 'online' && (
                  <>
                    {e.venue}
                    {e.address && (
                      <>
                        <br />
                        {e.address}
                        <br />
                        <ExternalLink href={directionsUrl(e.address)}>{t.detail.directions}</ExternalLink>
                      </>
                    )}
                  </>
                )}
                {e.format !== 'on_site' && (
                  <span className="facts__online">
                    {c.format.online}:{' '}
                    {registered && e.online_url ? <ExternalLink href={e.online_url}>{t.detail.joinOnline}</ExternalLink> : t.detail.onlineLinkHidden}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt>{t.detail.seats}</dt>
              <dd>{availability(e) === 'full' ? t.card.full : fmt(t.detail.seatsOf, { left: seatsLeft(e), capacity: e.capacity })}</dd>
            </div>
            {(e.price_note || e.external_ticket_url) && (
              <div>
                <dt>{t.detail.price}</dt>
                <dd>
                  {e.price_note}
                  {e.external_ticket_url && (
                    <span className="facts__online">
                      <ExternalLink href={e.external_ticket_url}>{t.detail.tickets}</ExternalLink>
                      <span className="facts__note">{t.detail.ticketsNote}</span>
                    </span>
                  )}
                </dd>
              </div>
            )}
          </dl>
          <RegisterBox event={e} mine={m} onChanged={refresh} />
          {registered && past && (
            <div className="btn-row">
              <LinkButton to={`/my-events/${e.id}/feedback`}>{t.detail.shareFeedback}</LinkButton>
              {m?.checkedIn && <Link to={`/my-events/${e.id}/certificate`}>{t.detail.certificate}</Link>}
            </div>
          )}
          {registered && e.networking_enabled && <Networking eventId={e.id} optedIn={!!m?.networkingOptIn} onChange={mine.reload} />}
        </aside>

        <div className="event-main stack-lg">
          {e.status === 'cancelled' && (
            <Banner tone="warning" title={t.detail.eventCancelled}>
              <p>{t.detail.eventCancelledBody}</p>
            </Banner>
          )}
          {e.status !== 'cancelled' && past && <Banner tone="info">{t.detail.ended}</Banner>}
          {e.status !== 'cancelled' && isLive(e) && registered && (
            <Banner tone="info" title={t.detail.liveNow}>
              <Link to={`/events/${e.id}/live`}>{t.detail.goLive}</Link>
            </Banner>
          )}
          {image && (
            <figure className="event-photo">
              <img src={image.src} width={image.width} height={image.height} alt={image.alt[lang]} />
              <figcaption>
                <a href={image.creditUrl} target="_blank" rel="noopener noreferrer">
                  {fmt(t.photoCredit, { credit: image.credit })}
                </a>
              </figcaption>
            </figure>
          )}
          {description.length > 0 && (
            <section className="stack" aria-labelledby="about">
              <h2 id="about">{t.detail.about}</h2>
              {description.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </section>
          )}
          {agenda.length > 0 && (
            <DataTable
              caption={t.detail.agenda}
              rows={agenda}
              rowKey={(r) => `${r.time}-${r.title}`}
              columns={[
                { header: t.detail.agendaTime, cell: (r) => r.time },
                { header: t.detail.agendaItem, cell: (r) => r.title },
              ]}
            />
          )}
          <section className="stack" aria-labelledby="details">
            <h2 id="details">{t.detail.details}</h2>
            <dl className="details-list">
              <div>
                <dt>{t.detail.organiser}</dt>
                <dd>
                  <OrganiserLine organiser={e.organisers} />
                  {e.organisers && <span className="text-muted"> · {c.organiserKind[e.organisers.kind]}</span>}
                </dd>
              </div>
              <div>
                <dt>{t.detail.languages}</dt>
                <dd>{languageList(e.languages, t.languageNames)}</dd>
              </div>
              <div>
                <dt>{t.detail.audience}</dt>
                <dd>{e.audience.length === 0 ? t.detail.everyone : e.audience.map((a) => c.situation[a]).join(', ')}</dd>
              </div>
              <div>
                <dt>{t.detail.stepFree}</dt>
                <dd>{e.step_free ? t.detail.yes : t.detail.no}</dd>
              </div>
            </dl>
          </section>
          {e.accessibility_notes && (
            <section className="stack" aria-labelledby="access">
              <h2 id="access">{t.detail.accessibility}</h2>
              <p>{e.accessibility_notes}</p>
            </section>
          )}
          {e.preparation && (
            <section className="stack" aria-labelledby="prep">
              <h2 id="prep">{t.detail.preparation}</h2>
              <p>{e.preparation}</p>
            </section>
          )}
          {!!updates.data?.length && (
            <section className="stack" aria-labelledby="updates">
              <h2 id="updates">{t.detail.updates}</h2>
              <UpdatesList updates={updates.data} />
            </section>
          )}
          {!!resources.data?.length && (
            <section className="stack" aria-labelledby="resources">
              <h2 id="resources">{t.detail.resources}</h2>
              <ResourceList resources={resources.data} />
            </section>
          )}
          <div className="event-report">
            <ReportForm targetType="event" targetId={e.id} label={t.report.event} />
          </div>
        </div>
      </div>
    </>
  )
}

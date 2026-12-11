import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Enums } from '../../shared/db.types'
import { formatDate, formatDateTime, formatTime } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { common, LANG_NAMES } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Badge, Button, Card, DataTable, EmptyState, ErrorState, Loading, Section, SelectField } from '../../shared/ui'
import { useUi } from '../../state/ui'
import { ConfirmBox } from './ConfirmBox'
import { AdminTop } from './ConsoleTop'
import { ReviewActions } from './ReviewActions'
import { strings } from './strings'
import { useAction } from './useAction'

const loadEvents = async () =>
  unwrap(await supabase.from('events').select('*, organisers(name, kind)').order('starts_at', { ascending: true }))

type EventRow = Awaited<ReturnType<typeof loadEvents>>[number]
type Run = ReturnType<typeof useAction>['run']

const STATUSES: Enums<'event_status'>[] = ['pending', 'approved', 'draft', 'rejected', 'cancelled']

/** One pending event with everything an administrator needs to decide, plus Approve / Reject. */
function PendingEvent({ event, run, busy, onDone }: { event: EventRow; run: Run; busy: boolean; onDone: () => void }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const review = async (approve: boolean, note: string) => {
    await run(
      () => supabase.rpc('review_event', { p_event: event.id, p_approve: approve, p_note: note || undefined }),
      approve ? t.eventApproved : t.eventRejected,
    )
    onDone()
  }
  const place = [event.venue, event.address].filter(Boolean).join(', ')
  const details: [string, ReactNode][] = [
    [t.event.organiser, event.organisers ? `${event.organisers.name} (${c.organiserKind[event.organisers.kind]})` : '—'],
    [t.event.when, `${formatDate(event.starts_at, lang)}, ${formatTime(event.starts_at, lang)}–${formatTime(event.ends_at, lang)}`],
    [t.event.format, c.format[event.format]],
    ...(place ? [[t.event.place, place] as [string, string]] : []),
    ...(event.online_url ? [[t.event.online, <a href={event.online_url}>{event.online_url}</a>] as [string, ReactNode]] : []),
    [t.event.capacity, String(event.capacity)],
    [t.event.languages, event.languages.map((l) => (l in LANG_NAMES ? LANG_NAMES[l as keyof typeof LANG_NAMES] : l)).join(', ')],
    [t.event.category, c.category[event.category]],
    [t.event.audience, event.audience.length ? event.audience.map((a) => c.situation[a]).join(', ') : t.event.everyone],
    [t.event.accessibility, [event.step_free ? t.event.stepFree : null, event.accessibility_notes].filter(Boolean).join('. ') || '—'],
    ...(event.price_note ? [[t.event.price, event.price_note] as [string, string]] : []),
  ]
  const agenda = Array.isArray(event.agenda) ? event.agenda : []
  return (
    <Card as="li" className="card--accent">
      <h3>{event.title}</h3>
      <p>{event.summary}</p>
      <dl className="detail-list">
        {details.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {event.description && (
        <>
          <h4>{t.event.description}</h4>
          <p className="prose-block">{event.description}</p>
        </>
      )}
      {agenda.length > 0 && (
        <>
          <h4>{t.event.agenda}</h4>
          <ul className="agenda-list">
            {agenda.map((row, i) => {
              const r = row && typeof row === 'object' && !Array.isArray(row) ? row : {}
              return (
                <li key={i}>
                  <span>{String(r.time ?? '')}</span> {String(r.title ?? '')}
                </li>
              )
            })}
          </ul>
        </>
      )}
      <ReviewActions busy={busy} onReview={(approve, note) => void review(approve, note)} />
    </Card>
  )
}

/** FR-13, TC-10/11: pending queue first, then every event with a status filter and Cancel. */
export default function AdminEventsPage() {
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const { data, error, loading, reload } = useQuery(loadEvents, [])
  const { run, busy, banner } = useAction()
  const [status, setStatus] = useState('')
  const [cancelling, setCancelling] = useState<EventRow | null>(null)

  const pending = (data ?? []).filter((e) => e.status === 'pending')
  const shown = (data ?? []).filter((e) => !status || e.status === status)

  const cancelEvent = async (event: EventRow) => {
    await run(() => supabase.rpc('cancel_event', { p_event: event.id }), t.eventCancelled)
    setCancelling(null)
    reload()
  }

  return (
    <>
      <AdminTop title={t.eventsTitle} lede={t.eventsLede} refresh={data} />
      {banner}
      {loading && !data && <Loading />}
      {error && <ErrorState onRetry={reload} />}
      {data && (
        <div className="console-stack">
          <Section title={fmt(t.pendingEvents, { count: pending.length })}>
            {pending.length === 0 ? (
              <EmptyState title={t.pendingEventsEmpty} />
            ) : (
              <ul className="queue">
                {pending.map((e) => (
                  <PendingEvent key={e.id} event={e} run={run} busy={busy} onDone={reload} />
                ))}
              </ul>
            )}
          </Section>
          <Section title={t.allEvents}>
            <div className="filter-row">
              <SelectField
                label={t.statusFilter}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                options={[{ value: '', label: t.allStatuses }, ...STATUSES.map((s) => ({ value: s, label: c.eventStatus[s] }))]}
              />
            </div>
            {cancelling && (
              <ConfirmBox
                text={fmt(t.confirmCancel, { title: cancelling.title })}
                confirmLabel={t.confirmCancelYes}
                cancelLabel={t.keep}
                busy={busy}
                onConfirm={() => void cancelEvent(cancelling)}
                onCancel={() => setCancelling(null)}
              />
            )}
            {shown.length === 0 ? (
              <EmptyState title={t.noEventsMatch} />
            ) : (
              <DataTable
                caption={fmt(t.eventsCaption, { count: shown.length })}
                rows={shown}
                rowKey={(e) => e.id}
                columns={[
                  { header: t.col.title, rowHeader: true, cell: (e) => <Link to={`/events/${e.id}`}>{e.title}</Link> },
                  { header: t.col.organiser, cell: (e) => e.organisers?.name ?? '—' },
                  { header: t.col.starts, cell: (e) => <span className="cell-nowrap">{formatDateTime(e.starts_at, lang)}</span> },
                  {
                    header: t.col.status,
                    cell: (e) => (e.status === 'pending' ? <Badge kind="pending" /> : <Badge kind="neutral">{c.eventStatus[e.status]}</Badge>),
                  },
                  { header: t.col.seats, cell: (e) => <span className="cell-nowrap">{fmt(t.seats, { n: e.registered_count, cap: e.capacity })}</span> },
                  {
                    header: t.col.actions,
                    cell: (e) =>
                      e.status === 'approved' || e.status === 'pending' ? (
                        <div className="cell-actions">
                          <Button variant="danger" onClick={() => setCancelling(e)} aria-label={`${t.cancelEvent}: ${e.title}`}>
                            {t.cancelEvent}
                          </Button>
                        </div>
                      ) : null,
                  },
                ]}
              />
            )}
          </Section>
        </div>
      )}
    </>
  )
}

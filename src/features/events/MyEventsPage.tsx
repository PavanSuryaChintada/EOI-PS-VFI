import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Bell, CircleX, Clock, MapPin, Radio } from 'lucide-react'
import type { Tables } from '../../shared/db.types'
import { formatDateTime } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Banner, Breadcrumbs, DateBlock, EmptyState, ErrorState, LinkButton, Loading, PageHeader, Section, SectionHead } from '../../shared/ui'
import { useSession } from '../../state/session'
import { useUi } from '../../state/ui'
import { isLive, isPast } from '../../domain/events'
import { fetchGroups, suggestGroups } from '../communities/api'
import { GroupCard } from '../communities/GroupCard'
import { useEventWhen, visibleResources, type EventRow, type Resource } from './api'
import { EventCard, ResourceList } from './parts'
import { strings } from './strings'
import './events.css'

type MyRow = { checked_in_at: string | null; event: EventRow }
type Reminder = Pick<Tables<'notifications'>, 'id' | 'title' | 'event_id'> & { events: { starts_at: string; ends_at: string } | null }

async function fetchMyEvents(userId: string) {
  const now = new Date().toISOString()
  const [regs, feedback, reminders] = await Promise.all([
    supabase
      .from('event_registrations')
      .select('checked_in_at, events(*, organisers(name, kind, status), event_resources(*))')
      .eq('user_id', userId)
      .eq('status', 'registered'),
    supabase.from('event_feedback').select('event_id').eq('user_id', userId),
    supabase
      .from('notifications')
      .select('id, title, event_id, events(starts_at, ends_at)')
      .eq('user_id', userId)
      .eq('kind', 'reminder')
      .is('read_at', null)
      .lte('due_at', now)
      .order('due_at', { ascending: false }),
  ])
  // An event hidden after a report is no longer readable, so its row comes back without the event.
  const rows: MyRow[] = unwrap(regs).flatMap((r) => (r.events ? [{ checked_in_at: r.checked_in_at, event: r.events }] : []))
  const past = rows.filter((r) => isPast(r.event)).sort((a, b) => b.event.starts_at.localeCompare(a.event.starts_at))
  const upcoming = rows.filter((r) => !isPast(r.event)).sort((a, b) => a.event.starts_at.localeCompare(b.event.starts_at))
  const resources = visibleResources(unwrap(regs).flatMap((r) => (r.events && isPast(r.events) ? r.events.event_resources : [])))
  return {
    upcoming,
    past,
    resources,
    feedbackGiven: new Set(unwrap(feedback).map((f) => f.event_id)),
    reminders: (unwrap(reminders) as Reminder[]).filter((n) => n.events && !isPast(n.events)),
  }
}

function EventRowItem({ row, children }: { row: MyRow; children?: ReactNode }) {
  const t = useStrings(strings)
  const when = useEventWhen()
  const e = row.event
  return (
    <li className="event-row">
      <DateBlock iso={e.starts_at} />
      <div className="event-row__body">
        <h3 className="event-row__title">
          <Link to={`/events/${e.id}`}>{e.title}</Link>
        </h3>
        <div className="event-row__meta">
          <span>
            <Clock aria-hidden size={16} />
            {when(e)}
          </span>
          <span>
            <MapPin aria-hidden size={16} />
            {e.format === 'online' ? t.card.online : e.venue}
          </span>
        </div>
        {e.status === 'cancelled' && (
          <p className="status-line status-line--warning">
            <CircleX aria-hidden size={18} />
            {t.card.cancelled}
          </p>
        )}
        {children && <div className="event-row__actions">{children}</div>}
      </div>
    </li>
  )
}

function FollowUp() {
  const t = useStrings(strings)
  const profile = useSession((s) => s.profile)
  const userId = useSession((s) => s.user?.id)
  const situation = profile?.situation ?? null
  const municipality = profile?.municipality_id ?? null
  const groups = useQuery(() => fetchGroups(userId), [userId])
  const events = useQuery(async (): Promise<EventRow[]> => {
    // Rule-based (D-15). Without a profile choice, 'other' matches events for everyone; '' matches online events only.
    return unwrap(
      await supabase
        .rpc('recommended_events', { p_situation: situation ?? 'other', p_municipality: municipality ?? '', p_limit: 3 })
        .select('*, organisers(name, kind, status)'),
    )
  }, [situation, municipality])
  const suggested = groups.data ? suggestGroups(groups.data, situation, municipality) : []

  return (
    <div className="warm-band stack-lg">
      {suggested.length > 0 && (
        <section className="stack" aria-labelledby="my-groups">
          <SectionHead id="my-groups" title={t.my.groups} link={{ to: '/groups', label: t.my.allGroups }} />
          <ul className="follow-grid">
            {suggested.map((g) => (
              <GroupCard key={g.id} group={g} />
            ))}
          </ul>
        </section>
      )}
      {!!events.data?.length && (
        <section className="stack" aria-labelledby="my-more">
          <SectionHead id="my-more" title={t.my.moreEvents} link={{ to: '/events', label: t.my.allEvents }} />
          <ul className="event-cards">
            {events.data.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

export default function MyEventsPage() {
  const t = useStrings(strings)
  const lang = useUi((s) => s.lang)
  const userId = useSession((s) => s.user?.id)
  const q = useQuery(() => (userId ? fetchMyEvents(userId) : Promise.resolve(null)), [userId])
  const resourcesFor = (id: string, all: Resource[]) => all.filter((r) => r.event_id === id)

  return (
    <>
      <Breadcrumbs items={[{ label: t.myEventsTitle }]} />
      <PageHeader title={t.myEventsTitle} lede={t.my.lede} />
      {q.error ? (
        <ErrorState onRetry={q.reload} />
      ) : !q.data ? (
        <Loading />
      ) : (
        <div className="stack-lg">
          {q.data.reminders.length > 0 && (
            <Banner tone="info" title={t.my.reminders}>
              <ul className="plain-list stack-sm">
                {q.data.reminders.map((n) => (
                  <li key={n.id}>
                    <Bell aria-hidden size={16} className="inline-icon" /> <Link to={`/events/${n.event_id}`}>{n.title}</Link>
                    {n.events && <> · {fmt(t.my.startsAt, { when: formatDateTime(n.events.starts_at, lang) })}</>}
                  </li>
                ))}
              </ul>
            </Banner>
          )}

          <Section title={t.my.upcoming}>
            {q.data.upcoming.length === 0 ? (
              <EmptyState title={t.my.noUpcoming} action={<LinkButton to="/events">{t.my.browse}</LinkButton>} />
            ) : (
              <ul className="event-rows">
                {q.data.upcoming.map((r) => (
                  <EventRowItem key={r.event.id} row={r}>
                    {r.event.status !== 'cancelled' && isLive(r.event) && (
                      <p className="status-line status-line--live">
                        <Radio aria-hidden size={18} />
                        {t.card.live} · <Link to={`/events/${r.event.id}/live`}>{t.detail.goLive}</Link>
                      </p>
                    )}
                  </EventRowItem>
                ))}
              </ul>
            )}
          </Section>

          <Section title={t.my.past}>
            {q.data.past.length === 0 ? (
              <p className="text-muted">{t.my.noPast}</p>
            ) : (
              <ul className="event-rows">
                {q.data.past.map((r) => {
                  const res = resourcesFor(r.event.id, q.data?.resources ?? [])
                  return (
                    <EventRowItem key={r.event.id} row={r}>
                      {r.event.status !== 'cancelled' &&
                        (q.data?.feedbackGiven.has(r.event.id) ? (
                          <p className="text-muted">{t.my.feedbackThanks}</p>
                        ) : (
                          <Banner tone="info" title={t.my.feedbackPrompt}>
                            <LinkButton to={`/my-events/${r.event.id}/feedback`}>{t.detail.shareFeedback}</LinkButton>
                          </Banner>
                        ))}
                      {r.checked_in_at && <Link to={`/my-events/${r.event.id}/certificate`}>{t.detail.certificate}</Link>}
                      {res.length > 0 && <ResourceList resources={res} />}
                    </EventRowItem>
                  )
                })}
              </ul>
            )}
          </Section>
          <FollowUp />
        </div>
      )}
    </>
  )
}

import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import type { Tables } from '../../shared/db.types'
import { formatRating, organiserDashboard, trendRows, type TrendRow } from '../../domain/organiser'
import { formatDateTime } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { BarList } from '../../shared/charts'
import { Badge, Breadcrumbs, DataTable, EmptyState, ErrorState, LinkButton, Loading, PageHeader, Section } from '../../shared/ui'
import { useUi } from '../../state/ui'
import { useMyOrganiser } from './hooks'
import { ApplicationStatus, StatusBadge } from './parts'
import { strings } from './strings'
import './organiser.css'

export default function OrganiserHomePage() {
  const t = useStrings(strings)
  const org = useMyOrganiser()

  if (org.loading) return <Loading />
  if (org.error) return <ErrorState onRetry={org.reload} />
  const organiser = org.data

  if (!organiser || organiser.status !== 'approved') {
    return (
      <>
        <Breadcrumbs items={[{ label: t.homeTitle }]} />
        <PageHeader title={t.home.introTitle} lede={t.home.introLede} />
        {organiser ? (
          <ApplicationStatus organiser={organiser} />
        ) : (
          <div className="card card--accent stack">
            <h2>{t.home.howTitle}</h2>
            <ol className="steps">
              <li>{t.home.how1}</li>
              <li>{t.home.how2}</li>
              <li>{t.home.how3}</li>
            </ol>
            <div className="btn-row">
              <LinkButton to="/organiser/apply" variant="primary">
                {t.home.applyButton}
              </LinkButton>
            </div>
          </div>
        )}
      </>
    )
  }
  return <Console organiser={organiser} />
}

type EventListRow = Pick<Tables<'events'>, 'id' | 'title' | 'starts_at' | 'status' | 'review_note' | 'registered_count' | 'capacity'>

function Console({ organiser }: { organiser: Tables<'organisers'> }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const events = useQuery(
    async () =>
      unwrap(
        await supabase
          .from('events')
          .select('id, title, starts_at, status, review_note, registered_count, capacity')
          .eq('organiser_id', organiser.id)
          .order('starts_at', { ascending: false }),
      ) as EventListRow[],
    [organiser.id],
  )

  return (
    <>
      <Breadcrumbs items={[{ label: t.homeTitle }]} />
      <PageHeader
        title={organiser.name}
        meta={
          <span className="cluster">
            <span>{c.organiserKind[organiser.kind]}</span>
            <Badge kind="verified" />
          </span>
        }
        actions={
          <LinkButton to="/organiser/events/new" variant="primary">
            <Plus aria-hidden size={20} />
            {t.home.createEvent}
          </LinkButton>
        }
      />
      <div className="stack-lg">
        {organiser.description && (
          <div className="card card--accent">
            <p className="org-measure">{organiser.description}</p>
          </div>
        )}

        <Dashboard />

        <Section title={t.home.eventsTitle}>
          {events.loading && !events.data ? (
            <Loading />
          ) : events.error ? (
            <ErrorState onRetry={events.reload} />
          ) : !events.data?.length ? (
            <EmptyState title={t.home.noEvents}>
              <p>{t.home.noEventsBody}</p>
            </EmptyState>
          ) : (
            <DataTable
              caption={t.home.eventsCaption}
              rows={events.data}
              rowKey={(e) => e.id}
              columns={[
                { header: t.home.colEvent, rowHeader: true, cell: (e) => <Link to={`/organiser/events/${e.id}`}>{e.title}</Link> },
                { header: t.home.colDate, cell: (e) => <span className="org-nowrap">{formatDateTime(e.starts_at, lang)}</span> },
                {
                  header: t.home.colStatus,
                  cell: (e) => (
                    <div className="org-status-cell">
                      <StatusBadge status={e.status} />
                      {e.status === 'rejected' && e.review_note && (
                        <span className="text-small">{fmt(t.home.reviewNote, { note: e.review_note })}</span>
                      )}
                    </div>
                  ),
                },
                { header: t.home.colRegistered, cell: (e) => fmt(t.home.seats, { registered: e.registered_count, capacity: e.capacity }) },
                {
                  header: t.home.colActions,
                  cell: (e) => (
                    <span className="org-actions">
                      <Link to={`/organiser/events/${e.id}`}>
                        {t.home.manage}
                        <span className="visually-hidden">: {e.title}</span>
                      </Link>
                      {e.status !== 'cancelled' && (
                        <Link to={`/organiser/events/${e.id}/edit`}>
                          {c.actions.edit}
                          <span className="visually-hidden">: {e.title}</span>
                        </Link>
                      )}
                    </span>
                  ),
                },
              ]}
            />
          )}
        </Section>
      </div>
    </>
  )
}

function Dashboard() {
  const t = useStrings(strings)
  const lang = useUi((s) => s.lang)
  const stats = useQuery(async () => organiserDashboard(trendRows(unwrap(await supabase.rpc('organiser_stats'))), new Date()), [])
  const d = stats.data
  const label = (r: TrendRow, value: number, of: number) => `${r.title} (${fmt(t.home.seats, { registered: value, capacity: of })})`
  const chart = { tableLabel: t.home.tableLabel, labelHead: t.home.colEvent }

  return (
    <Section title={t.home.trendsTitle}>
      <p className="privacy-note">{t.home.privacyNote}</p>
      {stats.loading && !d ? (
        <Loading />
      ) : stats.error || !d ? (
        <ErrorState onRetry={stats.reload} />
      ) : !d.upcoming.length && !d.past.length ? (
        <EmptyState title={t.home.noTrends}>
          <p>{t.home.noTrendsBody}</p>
        </EmptyState>
      ) : (
        <>
          <ul className="stat-grid org-stat-grid">
            <Kpi value={String(d.kpis.upcomingEvents)} label={t.home.kpiUpcoming} help={t.home.kpiUpcomingHelp} />
            <Kpi value={String(d.kpis.registrations)} label={t.home.kpiRegistrations} help={t.home.kpiRegistrationsHelp} />
            <Kpi value={d.kpis.attendancePct == null ? '–' : `${d.kpis.attendancePct}%`} label={t.home.kpiAttendance} help={t.home.kpiAttendanceHelp} />
            <Kpi
              value={d.kpis.avgRating == null ? '–' : formatRating(d.kpis.avgRating, lang)}
              unit={d.kpis.avgRating == null ? undefined : t.home.ofFive}
              label={t.home.kpiRating}
              help={d.kpis.avgRating == null ? t.home.noRating : fmt(t.home.kpiRatingHelp, { count: d.kpis.responses })}
            />
          </ul>
          <div className="stack-lg">
            {d.upcoming.length > 0 && (
              <BarList
                {...chart}
                title={t.home.upcomingChart}
                caption={t.home.upcomingCaption}
                valueLabel={t.home.kpiRegistrations}
                data={d.upcoming.map((r) => ({ label: label(r, r.registered, r.capacity), value: r.registered }))}
              />
            )}
            {d.past.length > 0 && (
              <BarList
                {...chart}
                title={t.home.pastChart}
                caption={t.home.pastCaption}
                valueLabel={t.home.checkIns}
                data={d.past.map((r) => ({ label: label(r, r.checkedIn, r.registered), value: r.checkedIn }))}
              />
            )}
          </div>
          <SharedComments events={d.past.filter((r) => r.feedbackCount > 0)} />
        </>
      )}
    </Section>
  )
}

function Kpi({ value, unit, label, help }: { value: string; unit?: string; label: string; help: string }) {
  return (
    <li>
      <span className="stat__value">
        {value} {unit && <small>{unit}</small>}
      </span>
      <strong>{label}</strong>
      <span className="text-small text-muted">{help}</span>
    </li>
  )
}

/** Consented comments from past events (event_feedback_summary never returns who wrote them). */
function SharedComments({ events }: { events: TrendRow[] }) {
  const t = useStrings(strings)
  const ids = events.map((e) => e.eventId)
  const comments = useQuery(
    async () =>
      (
        await Promise.all(
          events.map(async (e) => {
            const summary = unwrap(await supabase.rpc('event_feedback_summary', { p_event: e.eventId }))[0]
            return (summary?.comments ?? []).map((text) => ({ event: e.title, text }))
          }),
        )
      )
        .flat()
        // Identical comments on the same event read as noise; show each once.
        .filter((c, i, all) => all.findIndex((x) => x.event === c.event && x.text === c.text) === i),
    [ids.join()], // the event ids are the real dependency
  )
  if (!comments.data?.length) return null
  return (
    <div className="stack">
      <h3>{t.manage.comments}</h3>
      <p className="text-muted">{t.manage.feedbackNote}</p>
      <ul className="org-list">
        {comments.data.slice(0, 5).map((c, i) => (
          <li key={i}>
            <blockquote className="org-quote">{c.text}</blockquote>
            <span className="org-cell-meta">{c.event}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatNumber, keyCounts, labelOf, listAt, numAt, percent, readMetrics, recordAt, shortDay, type Metrics } from '../../domain/admin'
import { AreaChart, BarList, ColumnChart, DonutChart, Funnel, LineChart, type Datum } from '../../shared/charts'
import type { Json } from '../../shared/db.types'
import { formatDate } from '../../shared/format'
import { fmt, useLoc, useStrings } from '../../shared/i18n'
import { common, LANG_NAMES } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { topic, topicStyle } from '../../shared/topics'
import { useQuery } from '../../shared/useQuery'
import { DataTable, ErrorState, Loading, Section } from '../../shared/ui'
import { useUi } from '../../state/ui'
import { AdminTop } from './ConsoleTop'
import { dash } from './dashStrings'
import { strings } from './strings'
import { StatTiles, type Tile } from './StatTiles'

const PERIODS = [4, 12, 26] as const
const FUNNEL = ['users', 'onboarded', 'with_progress', 'registered', 'attended', 'gave_feedback'] as const

function PeriodSwitch({ value, onChange }: { value: number; onChange: (weeks: number) => void }) {
  const t = useStrings(dash)
  return (
    <div className="period-switch" role="group" aria-label={t.period}>
      <span className="stat__tag">{t.period}</span>
      <span className="period-switch__options">
        {PERIODS.map((w) => (
          <button key={w} type="button" aria-pressed={value === w} onClick={() => onChange(w)}>
            {fmt(t.weeks, { n: w })}
          </button>
        ))}
      </span>
    </div>
  )
}

/** docs/DASHBOARDS.md "Impact dashboard" for administrators and super admins (FR-18, brief success measures). */
export function ImpactDashboard() {
  const t = useStrings(dash)
  const s = useStrings(strings)
  const c = useStrings(common)
  const loc = useLoc()
  const lang = useUi((st) => st.lang)
  const [weeks, setWeeks] = useState(12)
  const metrics = useQuery(async () => readMetrics(unwrap(await supabase.rpc('platform_metrics'))), [])
  const analytics = useQuery(async () => unwrap(await supabase.rpc('admin_analytics', { p_weeks: weeks })), [weeks])
  const areas = useQuery(async () => unwrap(await supabase.from('info_areas').select('id, title')), [])

  const num = (n: number | null) => (n === null ? null : formatNumber(n, lang))
  const share = (part: number | null, whole: number | null) => {
    const pct = percent(part, whole)
    return pct === null ? null : fmt(s.ofWholePct, { part: num(part) ?? '', whole: num(whole) ?? '', pct })
  }
  const areaName = (id: string) => loc(areas.data?.find((a) => a.id === id)?.title) || id

  const tiles = (m: Metrics): Tile[] => {
    const median = m.median_minutes_to_first_task
    return [
      { tag: t.measure.checklist, label: t.kpi.onboarded, note: t.kpi.onboardedNote, value: share(m.users_onboarded, m.users) },
      { tag: t.measure.checklist, label: t.kpi.tasks, note: t.kpi.tasksNote, value: num(m.tasks_completed) },
      {
        tag: t.measure.time,
        label: t.kpi.median,
        note: t.kpi.medianNote,
        value: median === null ? null : fmt(t.hours, { n: formatNumber(Math.round((median / 60) * 10) / 10, lang) }),
      },
      { tag: t.measure.events, label: t.kpi.registrations, note: t.kpi.registrationsNote, value: num(m.registrations) },
      { tag: t.measure.events, label: t.kpi.attendance, note: t.kpi.attendanceNote, value: share(m.past_checked_in, m.past_registrations) },
      {
        tag: t.measure.feedback,
        label: t.kpi.rating,
        note: fmt(t.kpi.ratingNote, { count: num(m.feedback_count) ?? '0' }),
        value: m.avg_rating === null ? null : fmt(t.kpi.ratingValue, { n: formatNumber(m.avg_rating, lang) }),
      },
      { tag: t.measure.repeat, label: t.kpi.repeat, note: t.kpi.repeatNote, value: num(m.repeat_attendees) },
    ]
  }

  const weekly = (a: Json, key: string): Datum[] => listAt(a, 'weekly').map((w) => ({ label: shortDay(String(w.week), lang), value: numAt(w, key) }))
  const shares = (a: Json, key: string, names: object, unknown = t.notChosen): Datum[] =>
    keyCounts(a, key).map((d) => ({ label: d.key === 'unknown' ? unknown : labelOf(names, d.key), value: d.value }))
  const total = (rows: Datum[]) => rows.reduce((sum, d) => sum + d.value, 0)
  const common3 = { tableLabel: t.showTable }

  const m = metrics.data
  const a = analytics.data
  const failed = metrics.error ?? analytics.error

  return (
    <>
      <AdminTop title={t.impactTitle} lede={t.impactLede} meta={t.demoNote} actions={<PeriodSwitch value={weeks} onChange={setWeeks} />} />
      {failed && (
        <ErrorState
          onRetry={() => {
            metrics.reload()
            analytics.reload()
          }}
        />
      )}
      {!failed && (!m || a === undefined) && <Loading />}
      {m && a !== undefined && !failed && (
        <div className="console-stack">
          <p className="privacy-line">{t.privacyNote}</p>
          <StatTiles tiles={tiles(m)} noData={s.noData} />

          <Section title={t.attention.title}>
            <ul className="attention-bar">
              {[
                { n: m.events_pending ?? 0, label: t.attention.events, to: '/admin/events' },
                { n: m.organisers_pending ?? 0, label: t.attention.organisers, to: '/admin/organisers' },
                { n: m.reports_open ?? 0, label: t.attention.reports, to: '/admin/reports' },
                { n: m.sources_stale ?? 0, label: t.attention.sources, to: '/admin/info?stale=1' },
              ].map((q) => (
                <li key={q.to} className={q.n ? undefined : 'is-clear'}>
                  <span className={q.n ? 'attention-count' : 'attention-count attention-count--zero'}>{formatNumber(q.n, lang)}</span>
                  <Link to={q.to}>{q.label}</Link>
                </li>
              ))}
            </ul>
          </Section>

          <Section title={t.activity}>
            <p className="meta-line">{t.activityLede}</p>
            <div className="chart-grid">
              <AreaChart title={t.signups} data={weekly(a, 'signups')} valueLabel={t.signups.toLowerCase()} periodLabel={t.week} {...common3} />
              <LineChart title={t.tasksDone} data={weekly(a, 'tasks_done')} valueLabel={t.tasksDone.toLowerCase()} periodLabel={t.week} {...common3} />
              <ColumnChart title={t.registrationsWeekly} data={weekly(a, 'registrations')} valueLabel={t.registrationsWeekly.toLowerCase()} periodLabel={t.week} {...common3} />
              <AreaChart title={t.checkins} data={weekly(a, 'checkins')} valueLabel={t.checkins.toLowerCase()} periodLabel={t.week} color="var(--color-accent)" {...common3} />
            </div>
          </Section>

          <Section title={t.funnel}>
            <Funnel
              title={t.funnel}
              caption={t.funnelCaption}
              data={FUNNEL.map((k) => ({ label: t.funnelSteps[k], value: numAt(recordAt(a, 'funnel'), k) }))}
              valueLabel={t.people}
              labelHead={t.stage}
              ofPrevious={t.ofPrevious}
              {...common3}
            />
          </Section>

          <Section title={t.who}>
            <div className="chart-grid">
              <BarList title={t.bySituation} data={shares(a, 'by_situation', c.situation)} total={total(shares(a, 'by_situation', c.situation))} valueLabel={t.people} labelHead={t.group} {...common3} />
              <DonutChart title={t.byStage} data={shares(a, 'by_stage', c.stage)} valueLabel={t.people} labelHead={t.group} {...common3} />
              <BarList title={t.byLanguage} data={shares(a, 'by_language', LANG_NAMES)} total={total(shares(a, 'by_language', LANG_NAMES))} valueLabel={t.people} labelHead={t.group} {...common3} />
            </div>
          </Section>

          <Section title={t.work}>
            <div className="chart-grid">
              <BarList
                title={t.tasksByTopic}
                data={keyCounts(a, 'tasks_by_area').map((d) => ({ label: areaName(d.key), value: d.value, color: topic(d.key).color }))}
                valueLabel={t.tasksDone.toLowerCase()}
                labelHead={t.topic}
                {...common3}
              />
              <figure className="chart">
                <figcaption className="chart__title">{t.topSaved}</figcaption>
                {listAt(a, 'top_saved').length === 0 ? (
                  <p>{t.noneYet}</p>
                ) : (
                  <ol className="ranked-list">
                    {listAt(a, 'top_saved').map((g) => (
                      <li key={String(g.slug)} style={topicStyle(String(g.area_id))}>
                        <Link to={`/info/${String(g.area_id)}/${String(g.slug)}`}>{loc(g.title)}</Link>
                        <span className="meta-line">
                          {areaName(String(g.area_id))} · {fmt(t.saves, { n: numAt(g, 'count') })}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </figure>
            </div>
          </Section>

          <Section title={t.eventsHeading}>
            <div className="chart-grid">
              <DonutChart
                title={t.byCategory}
                data={keyCounts(a, 'events_by_category', 'registrations').map((d) => ({ label: labelOf(c.category, d.key), value: d.value }))}
                valueLabel={t.registrations}
                labelHead={t.category}
                {...common3}
              />
              <ColumnChart
                title={t.ratings}
                data={listAt(a, 'rating_distribution')
                  .map((r) => ({ label: fmt(t.ratingLabel, { n: numAt(r, 'rating') }), value: numAt(r, 'count') }))
                  .reverse()}
                valueLabel={t.responses}
                periodLabel={t.rating}
                {...common3}
              />
            </div>
            <DataTable
              caption={t.topEvents}
              rows={listAt(a, 'top_events')}
              rowKey={(e) => String(e.id)}
              columns={[
                { header: t.colEvent, rowHeader: true, cell: (e) => <Link to={`/events/${String(e.id)}`}>{String(e.title)}</Link> },
                { header: t.colDate, cell: (e) => <span className="cell-nowrap">{formatDate(String(e.starts_at), lang)}</span> },
                {
                  header: t.colRegistered,
                  cell: (e) => {
                    const cap = Math.max(1, numAt(e, 'capacity'))
                    return (
                      <span className="cell-nowrap">
                        {fmt(t.ofCapacity, { n: numAt(e, 'registered'), cap })}
                        <span className="meter" aria-hidden>
                          <span style={{ width: `${Math.min(100, (numAt(e, 'registered') / cap) * 100)}%` }} />
                        </span>
                      </span>
                    )
                  },
                },
              ]}
            />
          </Section>
        </div>
      )}
    </>
  )
}

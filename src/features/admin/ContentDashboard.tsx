import { Link } from 'react-router-dom'
import { formatNumber, keyCounts, listAt, numAt, recordAt } from '../../domain/admin'
import { AreaChart, DonutChart } from '../../shared/charts'
import { formatDate, isStale } from '../../shared/format'
import { fmt, useLoc, useStrings } from '../../shared/i18n'
import { supabase, unwrap } from '../../shared/supabase'
import { topic } from '../../shared/topics'
import { useQuery } from '../../shared/useQuery'
import { Badge, Button, ErrorState, Loading, Section } from '../../shared/ui'
import { useUi } from '../../state/ui'
import { AdminTop } from './ConsoleTop'
import { dash } from './dashStrings'
import { markSourceChecked } from './sources'
import { StatTiles } from './StatTiles'
import { strings } from './strings'
import { useAction } from './useAction'

async function loadContent() {
  const [metrics, areas, oldest] = await Promise.all([
    supabase.rpc('content_metrics'),
    supabase.from('info_areas').select('id, title'),
    supabase.from('info_sources').select('id, title, publisher, url, last_checked').order('last_checked').order('title').limit(5),
  ])
  return { m: unwrap(metrics), areas: unwrap(areas), oldest: unwrap(oldest) }
}

/** docs/DASHBOARDS.md "Content dashboard" for content administrators (D-32): the information base only. */
export function ContentDashboard() {
  const t = useStrings(dash)
  const s = useStrings(strings)
  const loc = useLoc()
  const lang = useUi((st) => st.lang)
  const { data, error, loading, reload } = useQuery(loadContent, [])
  const { run, busy, banner } = useAction()

  const n = (v: number) => formatNumber(v, lang)
  const m = recordAt(data?.m)
  const days = numAt(m, 'stale_after_days') || 90
  const byArea = listAt(data?.m, 'items_by_area')
  const published = byArea.reduce((sum, r) => sum + numAt(r, 'published'), 0)
  const hidden = byArea.reduce((sum, r) => sum + numAt(r, 'unpublished'), 0)
  const areaName = (id: string) => loc(data?.areas.find((a) => a.id === id)?.title) || id

  return (
    <>
      <AdminTop title={t.contentTitle} lede={t.contentLede} meta={t.demoNote} refresh={data} />
      {banner}
      {loading && !data && <Loading />}
      {error && <ErrorState onRetry={reload} />}
      {data && (
        <div className="console-stack">
          <StatTiles
            noData={s.noData}
            tiles={[
              { label: t.ckpi.sources, note: t.ckpi.sourcesNote, value: n(numAt(m, 'sources_total')) },
              { label: t.ckpi.stale, note: fmt(t.ckpi.staleNote, { days }), value: n(numAt(m, 'sources_stale')) },
              { label: t.ckpi.published, note: fmt(t.ckpi.publishedNote, { n: hidden }), value: n(published) },
              { label: t.ckpi.tasks, note: fmt(t.ckpi.tasksNote, { rules: n(numAt(m, 'rules_total')) }), value: n(numAt(m, 'tasks_total')) },
              { label: t.ckpi.reports, note: t.ckpi.reportsNote, value: n(numAt(m, 'reports_open_info')) },
            ]}
          />
          <div className="chart-grid">
            <DonutChart
              title={t.freshness}
              caption={t.freshnessCaption}
              data={keyCounts(data.m, 'freshness').map((d) => ({ label: fmt(t.ageBucket, { range: d.key }), value: d.value }))}
              valueLabel={s.sourcesHeading.toLowerCase()}
              labelHead={t.age}
              tableLabel={t.showTable}
            />
            <AreaChart
              title={t.guidesByTopic}
              data={byArea.map((r) => {
                const key = String(r.key)
                const off = numAt(r, 'unpublished')
                return {
                  label: off ? fmt(t.guidesLabel, { topic: areaName(key), n: off }) : areaName(key),
                  value: numAt(r, 'published'),
                  color: topic(key).color,
                }
              })}
              valueLabel={t.guides}
              periodLabel={t.topic}
              tableLabel={t.showTable}
            />
          </div>
          <Section title={t.checkNext}>
            <p className="meta-line">{t.checkNextLede}</p>
            <ul className="queue">
              {data.oldest.map((src) => (
                <li key={src.id} className="card">
                  <p>
                    <a href={src.url}>{src.title}</a> · {src.publisher}
                  </p>
                  <p className="cluster">
                    <span className="meta-line">{fmt(t.lastChecked, { date: formatDate(src.last_checked, lang) })}</span>
                    {isStale(src.last_checked, days) && <Badge kind="stale" />}
                  </p>
                  <div className="btn-row">
                    <Button
                      disabled={busy}
                      onClick={() => void run(() => markSourceChecked(src.id), fmt(s.markedChecked, { title: src.title })).then(reload)}
                    >
                      {s.markChecked}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            <p>
              <Link to="/admin/info">{s.infoTitle}</Link>
            </p>
          </Section>
        </div>
      )}
    </>
  )
}

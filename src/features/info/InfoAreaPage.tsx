import { Link, useParams } from 'react-router-dom'
import { oldestCheckedDate } from '../../domain/info'
import { formatDate } from '../../shared/format'
import { fmt, useLoc, useStrings } from '../../shared/i18n'
import { supabase, unwrap } from '../../shared/supabase'
import { topicStyle } from '../../shared/topics'
import { Badge, Breadcrumbs, EmptyState, ErrorState, Loading, PageHeader, Section, TopicIcon } from '../../shared/ui'
import { useQuery } from '../../shared/useQuery'
import { useUi } from '../../state/ui'
import { InfoNotFound } from './InfoNotFound'
import { strings } from './strings'
import './info.css'

async function loadArea(areaId: string) {
  const [area, items] = await Promise.all([
    supabase.from('info_areas').select('id, title, summary').eq('id', areaId).maybeSingle().then(unwrap),
    supabase
      .from('info_items')
      .select('id, slug, title, summary, kind, info_item_sources(info_sources(last_checked))')
      .eq('area_id', areaId)
      .order('sort')
      .then(unwrap),
  ])
  return { area, items }
}

export default function InfoAreaPage() {
  const { areaId = '' } = useParams()
  const t = useStrings(strings)
  const loc = useLoc()
  const lang = useUi((s) => s.lang)
  const { data, error, loading, reload } = useQuery(() => loadArea(areaId), [areaId])

  if (error) return <ErrorState onRetry={reload} />
  if (loading || !data) return <Loading />
  if (!data.area) return <InfoNotFound />

  const title = loc(data.area.title)
  return (
    <>
      <Breadcrumbs items={[{ label: t.indexTitle, to: '/info' }, { label: title }]} />
      <PageHeader
        title={title}
        meta={
          <span className="area-chip">
            <TopicIcon areaId={data.area.id} />
          </span>
        }
        lede={loc(data.area.summary)}
      />
      <Section title={t.pagesTitle}>
        {data.items.length === 0 ? (
          <EmptyState title={t.emptyArea} action={<Link to="/info">{t.browseTopics}</Link>} />
        ) : (
          <ul className="card-list">
            {data.items.map((i) => {
              const checked = oldestCheckedDate(i.info_item_sources.map((s) => s.info_sources))
              return (
                <li key={i.id} className="card card--link topic-accent" style={topicStyle(areaId)}>
                  <h3>
                    <Link to={`/info/${areaId}/${i.slug}`}>{loc(i.title)}</Link>
                  </h3>
                  <p>{loc(i.summary)}</p>
                  <p className="cluster text-small text-muted">
                    <Badge kind={i.kind} />
                    {checked && <span>{fmt(t.checked, { date: formatDate(checked, lang) })}</span>}
                  </p>
                </li>
              )
            })}
          </ul>
        )}
      </Section>
    </>
  )
}

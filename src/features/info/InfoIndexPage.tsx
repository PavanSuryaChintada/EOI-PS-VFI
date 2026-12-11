import { Link, useSearchParams } from 'react-router-dom'
import { searchItems } from '../../domain/info'
import { fmt, useLoc, useStrings } from '../../shared/i18n'
import { supabase, unwrap } from '../../shared/supabase'
import { topic, topicStyle } from '../../shared/topics'
import { Badge, Breadcrumbs, ErrorState, LinkTile, Loading, PageHeader, Section, TextField } from '../../shared/ui'
import { useQuery } from '../../shared/useQuery'
import { useUi } from '../../state/ui'
import { strings } from './strings'
import './info.css'

async function loadIndex() {
  const [areas, items] = await Promise.all([
    supabase.from('info_areas').select('id, title, summary').order('sort').then(unwrap),
    supabase.from('info_items').select('id, slug, area_id, title, summary, kind').order('sort').then(unwrap),
  ])
  return { areas, items }
}

export default function InfoIndexPage() {
  const t = useStrings(strings)
  const loc = useLoc()
  const lang = useUi((s) => s.lang)
  // The query lives in the URL, so the header search (/info?q=...) and the back button both work.
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const { data, error, loading, reload } = useQuery(loadIndex, [])
  const results = data ? searchItems(data.items, query, lang) : []
  const areaTitle = (id: string) => loc(data?.areas.find((a) => a.id === id)?.title)
  const guides = (n: number) => (n === 1 ? t.guidesOne : fmt(t.guidesMany, { count: n }))

  return (
    <>
      <Breadcrumbs items={[{ label: t.indexTitle }]} />
      <PageHeader title={t.indexTitle} lede={t.indexLede} />
      <form role="search" className="info-search" onSubmit={(e) => e.preventDefault()}>
        <TextField
          type="search"
          label={t.searchLabel}
          help={t.searchHelp}
          value={query}
          onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
        />
      </form>
      {error ? (
        <ErrorState onRetry={reload} />
      ) : !data ? (
        loading && <Loading />
      ) : (
        <>
          {query.trim() !== '' && (
            <div className="info-results">
              <p role="status" className="info-results__count">
                {results.length === 0
                  ? fmt(t.noResults, { query: query.trim() })
                  : results.length === 1
                    ? fmt(t.resultsOne, { query: query.trim() })
                    : fmt(t.resultsMany, { count: results.length, query: query.trim() })}
              </p>
              {results.length > 0 && (
                <ul className="card-list">
                  {results.map((i) => (
                    <li key={i.id} className="card card--link topic-accent" style={topicStyle(i.area_id)}>
                      <p className="info-result__title">
                        <Link to={`/info/${i.area_id}/${i.slug}`}>{loc(i.title)}</Link>
                      </p>
                      <p>{loc(i.summary)}</p>
                      <p className="cluster text-small text-muted">
                        <Badge kind={i.kind} />
                        <span>{areaTitle(i.area_id)}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <Section title={t.topicsTitle}>
            <ul className="tile-grid">
              {data.areas.map((a) => {
                const { Icon } = topic(a.id)
                return (
                  <li key={a.id}>
                    <LinkTile
                      to={`/info/${a.id}`}
                      areaId={a.id}
                      icon={<Icon size={24} />}
                      title={loc(a.title)}
                      description={loc(a.summary)}
                      meta={guides(data.items.filter((i) => i.area_id === a.id).length)}
                    />
                  </li>
                )
              })}
            </ul>
          </Section>
        </>
      )}
    </>
  )
}

import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal } from 'lucide-react'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Breadcrumbs, Button, Checkbox, EmptyState, ErrorState, Loading, PageHeader, SelectField, Sheet, TextField } from '../../shared/ui'
import {
  activeFilterCount,
  applyFilters,
  CATEGORIES,
  EMPTY_FILTERS,
  EVENT_LANGUAGES,
  FORMATS,
  ONLINE,
  pageCount,
  pageRange,
  parseFilters,
  parsePage,
  serializeFilters,
  SITUATIONS,
  type EventFilters,
} from '../../domain/eventFilters'
import { EVENT_SELECT, type EventRow } from './api'
import { Pager } from './Pager'
import { EventCard } from './parts'
import { strings } from './strings'
import './events.css'

type Municipality = { id: string; name: string }

function FilterForm({ filters, municipalities, onChange }: { filters: EventFilters; municipalities: Municipality[]; onChange: (patch: Partial<EventFilters>) => void }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const pick = <T extends string>(v: string) => (v === '' ? null : (v as T))
  return (
    <div className="filter-form">
      <SelectField
        label={t.filters.city}
        value={filters.city ?? ''}
        onChange={(e) => onChange({ city: pick(e.target.value) })}
        options={[{ value: '', label: t.filters.anyCity }, ...municipalities.map((m) => ({ value: m.id, label: m.name })), { value: ONLINE, label: t.filters.online }]}
      />
      <TextField label={t.filters.from} type="date" value={filters.from ?? ''} onChange={(e) => onChange({ from: pick(e.target.value) })} />
      <TextField label={t.filters.to} type="date" value={filters.to ?? ''} min={filters.from ?? undefined} onChange={(e) => onChange({ to: pick(e.target.value) })} />
      <SelectField
        label={t.filters.category}
        value={filters.category ?? ''}
        onChange={(e) => onChange({ category: pick(e.target.value) })}
        options={[{ value: '', label: t.filters.anyCategory }, ...CATEGORIES.map((v) => ({ value: v, label: c.category[v] }))]}
      />
      <SelectField
        label={t.filters.language}
        value={filters.language ?? ''}
        onChange={(e) => onChange({ language: pick(e.target.value) })}
        options={[{ value: '', label: t.filters.anyLanguage }, ...EVENT_LANGUAGES.map((v) => ({ value: v, label: t.languageNames[v] }))]}
      />
      <SelectField
        label={t.filters.format}
        value={filters.format ?? ''}
        onChange={(e) => onChange({ format: pick(e.target.value) })}
        options={[{ value: '', label: t.filters.anyFormat }, ...FORMATS.map((v) => ({ value: v, label: c.format[v] }))]}
      />
      <SelectField
        label={t.filters.audience}
        value={filters.audience ?? ''}
        onChange={(e) => onChange({ audience: pick(e.target.value) })}
        options={[{ value: '', label: t.filters.anyAudience }, ...SITUATIONS.map((v) => ({ value: v, label: c.situation[v] }))]}
      />
      <Checkbox label={t.filters.stepFree} checked={filters.stepFree} onChange={(e) => onChange({ stepFree: e.target.checked })} />
      <Checkbox label={t.filters.includePast} checked={filters.includePast} onChange={(e) => onChange({ includePast: e.target.checked })} />
      {activeFilterCount(filters) > 0 && (
        <Button variant="text" onClick={() => onChange(EMPTY_FILTERS)}>
          {c.actions.clearFilters}
        </Button>
      )}
    </div>
  )
}

export default function EventsPage() {
  const t = useStrings(strings)
  const c = useStrings(common)
  const [params, setParams] = useSearchParams()
  const [sheetOpen, setSheetOpen] = useState(false)
  const filters = parseFilters(params)
  const key = serializeFilters(filters).toString()

  const page = parsePage(params)
  const categoryFree = serializeFilters({ ...filters, category: null }).toString()
  const resultsHeading = useRef<HTMLHeadingElement>(null)

  const municipalities = useQuery(async () => unwrap(await supabase.from('municipalities').select('id, name').order('name')), [])
  // One page only (FR-06): `count: 'exact'` gives the total for the heading and the pager.
  const events = useQuery(async (): Promise<{ rows: EventRow[]; total: number; page: number }> => {
    const fetchPage = async (p: number) => {
      const [from, to] = pageRange(p)
      return applyFilters(supabase.from('events').select(EVENT_SELECT, { count: 'exact' }), filters).order('starts_at').range(from, to)
    }
    let shown = page
    let res = await fetchPage(page)
    // A page past the end (old link, fewer results now): show page 1 instead of an error.
    if (res.error?.code === 'PGRST103' && page > 1) res = await fetchPage((shown = 1))
    return { rows: unwrap(res), total: res.count ?? 0, page: shown }
  }, [key, page]) // `key` is the canonical form of `filters`.
  // Counts per type of event under the other filters, for the chips. Only the category column is read.
  const counts = useQuery(async () => {
    const rows = unwrap(await applyFilters(supabase.from('events').select('category'), { ...filters, category: null }))
    const byCategory = new Map<string, number>()
    for (const r of rows) byCategory.set(r.category, (byCategory.get(r.category) ?? 0) + 1)
    return { all: rows.length, byCategory }
  }, [categoryFree])

  // Any filter change starts again at page 1 (serializeFilters never writes `page`).
  const onChange = (patch: Partial<EventFilters>) => setParams(serializeFilters({ ...filters, ...patch }), { replace: true })
  const active = activeFilterCount(filters)
  const total = events.data?.total ?? 0
  const shownPage = events.data?.page ?? page
  const [first, last] = pageRange(shownPage)
  const eventsText = total === 1 ? t.results.one : fmt(t.results.many, { count: total })
  const cityName = filters.city === ONLINE ? null : municipalities.data?.find((m) => m.id === filters.city)?.name
  const summary =
    filters.city === ONLINE ? fmt(t.results.online, { events: eventsText }) : cityName ? fmt(t.results.inCity, { events: eventsText, city: cityName }) : eventsText
  const chips = CATEGORIES.filter((cat) => (counts.data?.byCategory.get(cat) ?? 0) > 0 || cat === filters.category)
  const form = <FilterForm filters={filters} municipalities={municipalities.data ?? []} onChange={onChange} />

  return (
    <>
      <Breadcrumbs items={[{ label: t.eventsTitle }]} />
      <PageHeader title={t.eventsTitle} lede={t.eventsLede} />
      <div className="split split--aside-left events-layout">
        <aside className="panel events-filters" aria-labelledby="event-filters-title">
          <h2 id="event-filters-title" className="panel__title">
            {t.filters.title}
          </h2>
          {form}
        </aside>
        <div className="events-results">
          <div className="events-toolbar">
            <h2 className="events-count" aria-live="polite" tabIndex={-1} ref={resultsHeading}>
              {events.loading && !events.data ? `${c.status.loading}…` : summary}
            </h2>
            <Button className="events-filters-toggle" onClick={() => setSheetOpen(true)}>
              <SlidersHorizontal aria-hidden size={18} />
              {active > 0 ? fmt(t.filters.buttonCount, { count: active }) : t.filters.button}
            </Button>
          </div>
          {counts.data && (
            <div className="category-chips" role="group" aria-label={t.categoryNav}>
              <button type="button" className="chip" aria-pressed={!filters.category} onClick={() => onChange({ category: null })}>
                {t.all} ({counts.data.all})
              </button>
              {chips.map((cat) => (
                <button key={cat} type="button" className="chip" aria-pressed={filters.category === cat} onClick={() => onChange({ category: cat })}>
                  {c.category[cat]} ({counts.data?.byCategory.get(cat) ?? 0})
                </button>
              ))}
            </div>
          )}
          {events.error ? (
            <ErrorState onRetry={events.reload} />
          ) : !events.data ? (
            <Loading />
          ) : events.data.rows.length === 0 ? (
            <EmptyState
              title={t.results.emptyTitle}
              action={
                active > 0 && (
                  <Button onClick={() => onChange(EMPTY_FILTERS)}>{c.actions.clearFilters}</Button>
                )
              }
            >
              <p>{t.results.emptyBody}</p>
            </EmptyState>
          ) : (
            <>
              <ul className="event-cards">
                {events.data.rows.map((e) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </ul>
              <Pager
                page={shownPage}
                pageCount={pageCount(total)}
                summary={fmt(t.pager.showing, { from: first + 1, to: Math.min(last + 1, total), total })}
                onNavigate={() => requestAnimationFrame(() => resultsHeading.current?.focus())}
              />
            </>
          )}
        </div>
      </div>
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={t.filters.title}>
        {sheetOpen && form}
      </Sheet>
    </>
  )
}

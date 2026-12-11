import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { isHttpsUrl, oldestDate, todayInSweden } from '../../domain/admin'
import type { Enums, Tables } from '../../shared/db.types'
import { formatDate, isStale, STALE_AFTER_DAYS } from '../../shared/format'
import { fmt, useLoc, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Badge, Button, Card, Checkbox, DataTable, EmptyState, ErrorState, LinkButton, Loading, Section, SelectField, TextField } from '../../shared/ui'
import { useUi } from '../../state/ui'
import { AdminTop } from './ConsoleTop'
import { strings } from './strings'
import { markSourceChecked } from './sources'
import { useAction } from './useAction'

type Source = Tables<'info_sources'>
type SourceDraft = { title: string; publisher: string; url: string; kind: Enums<'source_kind'> }
const KINDS: Enums<'source_kind'>[] = ['official', 'community']

async function loadInfoBase() {
  const [items, sources, areas, setting] = await Promise.all([
    supabase.from('info_items').select('id, area_id, slug, title, kind, published, sort, info_item_sources(info_sources(last_checked))'),
    supabase.from('info_sources').select('*').order('publisher').order('title'),
    supabase.from('info_areas').select('id, title, sort').order('sort'),
    supabase.from('app_settings').select('value').eq('key', 'stale_after_days').maybeSingle(),
  ])
  const staleDays = Number(unwrap(setting)?.value) || STALE_AFTER_DAYS
  return { items: unwrap(items), sources: unwrap(sources), areas: unwrap(areas), staleDays }
}

/** Add or edit one source; validates required fields and https URLs before writing. */
function SourceForm({ source, onClose }: { source: Source | null; onClose: (saved: boolean) => void }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const { run, show, busy, banner } = useAction()
  const [draft, setDraft] = useState<SourceDraft>(
    source ? { title: source.title, publisher: source.publisher, url: source.url, kind: source.kind } : { title: '', publisher: '', url: 'https://', kind: 'official' },
  )
  const [errors, setErrors] = useState<Partial<Record<keyof SourceDraft, string>>>({})
  const set = (k: keyof SourceDraft) => (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [k]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!draft.title.trim()) next.title = t.required
    if (!draft.publisher.trim()) next.publisher = t.required
    if (!isHttpsUrl(draft.url)) next.url = t.urlInvalid
    setErrors(next)
    if (Object.keys(next).length) return
    const row = { title: draft.title.trim(), publisher: draft.publisher.trim(), url: draft.url.trim(), kind: draft.kind }
    const code = await run(
      () =>
        source
          ? supabase.from('info_sources').update(row).eq('id', source.id)
          : supabase.from('info_sources').insert({ ...row, last_checked: todayInSweden() }),
      t.sourceSaved,
    )
    if (code.includes('duplicate key')) {
      setErrors({ url: t.urlTaken })
      show('error', t.urlTaken)
    } else if (!code) onClose(true)
  }

  return (
    <Card>
      <form className="form-grid" onSubmit={(e) => void submit(e)} noValidate>
        <h3>{source ? fmt(t.editSourceNamed, { title: source.title }) : t.addSource}</h3>
        {banner}
        <div className="form-grid form-grid--two">
          <TextField label={t.source.title} value={draft.title} onChange={set('title')} error={errors.title} required />
          <TextField label={t.source.publisher} help={t.source.publisherHelp} value={draft.publisher} onChange={set('publisher')} error={errors.publisher} required />
          <TextField label={t.source.url} help={t.source.urlHelp} type="url" value={draft.url} onChange={set('url')} error={errors.url} required />
          <SelectField label={t.source.kind} value={draft.kind} onChange={set('kind')} options={KINDS.map((k) => ({ value: k, label: c.sourceKind[k] }))} />
        </div>
        <div className="btn-row">
          <Button type="submit" variant="primary" disabled={busy}>
            {t.saveSource}
          </Button>
          <Button onClick={() => onClose(false)}>{c.actions.cancel}</Button>
        </div>
      </form>
    </Card>
  )
}

/** FR-13, TC-05: information pages and sources with last-checked dates and stale flags. */
export default function AdminInfoPage() {
  const t = useStrings(strings)
  const c = useStrings(common)
  const loc = useLoc()
  const lang = useUi((s) => s.lang)
  const [params, setParams] = useSearchParams()
  const onlyStale = params.get('stale') === '1'
  const { data, error, loading, reload } = useQuery(loadInfoBase, [])
  const { run, show, busy, banner } = useAction()
  const [editing, setEditing] = useState<Source | 'new' | null>(null)

  const staleDays = data?.staleDays ?? STALE_AFTER_DAYS
  const stale = (date: string | null) => date !== null && isStale(date, staleDays)
  const areaSort = new Map((data?.areas ?? []).map((a) => [a.id, a]))
  const items = (data?.items ?? [])
    .map((i) => ({ ...i, oldest: oldestDate(i.info_item_sources.flatMap((l) => (l.info_sources ? [l.info_sources.last_checked] : []))) }))
    .filter((i) => !onlyStale || stale(i.oldest))
    .sort((a, b) => (areaSort.get(a.area_id)?.sort ?? 0) - (areaSort.get(b.area_id)?.sort ?? 0) || a.sort - b.sort)
  const sources = (data?.sources ?? []).filter((s) => !onlyStale || stale(s.last_checked))

  const markChecked = async (s: Source) => {
    await run(() => markSourceChecked(s.id), fmt(t.markedChecked, { title: s.title }))
    reload()
  }

  const checkedCell = (date: string | null, empty: string) =>
    date ? (
      <span className="cluster">
        <span className="cell-nowrap">{formatDate(date, lang)}</span>
        {stale(date) && <Badge kind="stale" />}
      </span>
    ) : (
      empty
    )

  return (
    <>
      <AdminTop
        title={t.infoTitle}
        lede={fmt(t.infoLede, { days: staleDays })}
        actions={<LinkButton to="/admin/info/new">{t.newItem}</LinkButton>}
      />
      {banner}
      {loading && !data && <Loading />}
      {error && <ErrorState onRetry={reload} />}
      {data && (
        <div className="console-stack">
          <Checkbox
            label={t.onlyStale}
            checked={onlyStale}
            onChange={(e) => setParams(e.target.checked ? { stale: '1' } : {}, { replace: true })}
          />
          <Section title={t.itemsHeading}>
            {items.length === 0 ? (
              <EmptyState title={onlyStale ? t.staleEmpty : t.itemsEmpty} />
            ) : (
              <DataTable
                caption={fmt(t.itemsCaption, { count: items.length })}
                rows={items}
                rowKey={(i) => i.id}
                columns={[
                  { header: t.col.title, rowHeader: true, cell: (i) => <Link to={`/admin/info/${i.id}`}>{loc(i.title)}</Link> },
                  { header: t.col.area, cell: (i) => loc(areaSort.get(i.area_id)?.title) },
                  { header: t.col.kind, cell: (i) => <Badge kind={i.kind} /> },
                  { header: t.col.published, cell: (i) => (i.published ? t.publishedYes : <Badge kind="neutral">{t.publishedNo}</Badge>) },
                  { header: t.col.checked, cell: (i) => checkedCell(i.oldest, t.noSources) },
                ]}
              />
            )}
          </Section>
          <Section title={t.sourcesHeading}>
            {editing ? (
              <SourceForm
                key={editing === 'new' ? 'new' : editing.id}
                source={editing === 'new' ? null : editing}
                onClose={(saved) => {
                  setEditing(null)
                  if (saved) {
                    show('success', t.sourceSaved)
                    reload()
                  }
                }}
              />
            ) : (
              <div className="btn-row">
                <Button onClick={() => setEditing('new')}>{t.addSource}</Button>
              </div>
            )}
            {sources.length === 0 ? (
              <EmptyState title={onlyStale ? t.staleEmpty : t.sourcesEmpty} />
            ) : (
              <DataTable
                caption={fmt(t.sourcesCaption, { count: sources.length })}
                rows={sources}
                rowKey={(s) => s.id}
                columns={[
                  { header: t.col.title, rowHeader: true, cell: (s) => <a href={s.url}>{s.title}</a> },
                  { header: t.col.publisher, cell: (s) => s.publisher },
                  { header: t.col.kind, cell: (s) => <Badge kind={s.kind} /> },
                  { header: t.col.lastChecked, cell: (s) => checkedCell(s.last_checked, '—') },
                  {
                    header: t.col.actions,
                    cell: (s) => (
                      <div className="cell-actions">
                        <Button disabled={busy || s.last_checked === todayInSweden()} onClick={() => void markChecked(s)} aria-label={`${t.markChecked}: ${s.title}`}>
                          {t.markChecked}
                        </Button>
                        <Button variant="text" onClick={() => setEditing(s)} aria-label={fmt(t.editSourceNamed, { title: s.title })}>
                          {c.actions.edit}
                        </Button>
                      </div>
                    ),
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

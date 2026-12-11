import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { toLocalized, toSteps, validateInfoItem, type InfoDraft, type InfoError } from '../../domain/admin'
import type { Enums, Json } from '../../shared/db.types'
import { fmt, LANGS, useLoc, useStrings, type Lang } from '../../shared/i18n'
import { common, LANG_NAMES } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Banner, Button, Checkbox, EmptyState, ErrorState, Loading, Section, SelectField, TextArea, TextField } from '../../shared/ui'
import { AdminTop } from './ConsoleTop'
import { strings } from './strings'
import { useAction } from './useAction'

const KINDS: Enums<'source_kind'>[] = ['official', 'community']
const EMPTY: Record<Lang, string> = { en: '', sv: '', hi: '' }

async function loadEditor(id: string) {
  const isNew = id === 'new'
  const [areas, municipalities, sources, item, links] = await Promise.all([
    supabase.from('info_areas').select('id, title, sort').order('sort'),
    supabase.from('municipalities').select('id, name').order('name'),
    supabase.from('info_sources').select('id, title, publisher').order('publisher').order('title'),
    isNew ? null : supabase.from('info_items').select('*').eq('id', id).maybeSingle(),
    isNew ? null : supabase.from('info_item_sources').select('source_id, sort').eq('info_item_id', id).order('sort'),
  ])
  return {
    areas: unwrap(areas),
    municipalities: unwrap(municipalities),
    sources: unwrap(sources),
    item: item ? unwrap(item) : null,
    sourceIds: links ? unwrap(links).map((l) => l.source_id) : [],
  }
}

type Loaded = Awaited<ReturnType<typeof loadEditor>>

/** The raw text for one language (no fallback: editing shows exactly what is stored). */
function rawText(value: Json | undefined, lang: Lang): string {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ''
  const v = value[lang]
  return typeof v === 'string' ? v : Array.isArray(v) ? v.filter((s) => typeof s === 'string').join('\n') : ''
}
const perLang = (value: Json | undefined) => Object.fromEntries(LANGS.map((l) => [l, rawText(value, l)])) as Record<Lang, string>

function InfoForm({ id, data, justSaved }: { id: string; data: Loaded; justSaved: boolean }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const loc = useLoc()
  const navigate = useNavigate()
  const { run, show, busy, banner } = useAction()
  const item = data.item
  const [draft, setDraft] = useState<InfoDraft>({
    areaId: item?.area_id ?? '',
    slug: item?.slug ?? '',
    title: item ? perLang(item.title) : EMPTY,
    summary: item ? perLang(item.summary) : EMPTY,
  })
  const [steps, setSteps] = useState<Record<Lang, string>>(item ? perLang(item.steps) : EMPTY)
  const [kind, setKind] = useState<Enums<'source_kind'>>(item?.kind ?? 'official')
  const [published, setPublished] = useState(item?.published ?? true)
  const [municipality, setMunicipality] = useState(item?.municipality_id ?? '')
  const [sourceIds, setSourceIds] = useState(data.sourceIds)
  const [toLink, setToLink] = useState('')
  const [errors, setErrors] = useState<Partial<Record<'area' | 'slug' | 'title' | 'summary', InfoError | 'slugTaken'>>>({})

  const errorText = (k: keyof typeof errors) => {
    const e = errors[k]
    return e === 'slugTaken' ? t.slugTaken : e ? t.infoErrors[e] : undefined
  }
  const setLangText = (field: 'title' | 'summary', lang: Lang, value: string) =>
    setDraft((d) => ({ ...d, [field]: { ...d[field], [lang]: value } }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const found = validateInfoItem(draft)
    setErrors(found)
    if (Object.keys(found).length) {
      show('error', t.checkForm)
      return
    }
    const row = {
      area_id: draft.areaId,
      slug: draft.slug.trim(),
      kind,
      published,
      municipality_id: municipality || null,
      title: toLocalized(draft.title),
      summary: toLocalized(draft.summary),
      steps: toSteps(steps),
    }
    let savedId = id
    const code = await run(async () => {
      const res =
        id === 'new'
          ? await supabase.from('info_items').insert(row).select('id').single()
          : await supabase.from('info_items').update(row).eq('id', id).select('id').single()
      if (res.error) return res
      savedId = res.data.id
      const cleared = await supabase.from('info_item_sources').delete().eq('info_item_id', savedId)
      if (cleared.error || sourceIds.length === 0) return cleared
      return supabase.from('info_item_sources').insert(sourceIds.map((source_id, sort) => ({ info_item_id: savedId, source_id, sort })))
    }, t.itemSaved)
    if (code.includes('duplicate key')) {
      setErrors({ slug: 'slugTaken' })
      show('error', t.slugTaken)
    } else if (!code && id === 'new') navigate(`/admin/info/${savedId}`, { replace: true, state: { saved: true } })
  }

  const linked = sourceIds.map((sid) => data.sources.find((s) => s.id === sid)).filter((s) => s !== undefined)
  const unlinked = data.sources.filter((s) => !sourceIds.includes(s.id))

  return (
    <form className="console-stack" onSubmit={(e) => void submit(e)} noValidate>
      {banner ?? (justSaved && <Banner tone="success">{t.itemSaved}</Banner>)}
      <Section title={t.settingsHeading}>
        <div className="form-grid form-grid--two">
          <SelectField
            label={t.area}
            value={draft.areaId}
            onChange={(e) => setDraft((d) => ({ ...d, areaId: e.target.value }))}
            error={errorText('area')}
            options={[{ value: '', label: t.chooseArea }, ...data.areas.map((a) => ({ value: a.id, label: loc(a.title) }))]}
          />
          <TextField
            label={t.slug}
            help={t.slugHelp}
            value={draft.slug}
            onChange={(e) => setDraft((d) => ({ ...d, slug: e.target.value }))}
            error={errorText('slug')}
            required
            autoCapitalize="none"
            spellCheck={false}
          />
          <SelectField
            label={t.kind}
            help={t.kindHelp}
            value={kind}
            onChange={(e) => setKind(e.target.value as Enums<'source_kind'>)}
            options={KINDS.map((k) => ({ value: k, label: c.sourceKind[k] }))}
          />
          <SelectField
            label={t.municipality}
            value={municipality}
            onChange={(e) => setMunicipality(e.target.value)}
            options={[{ value: '', label: t.national }, ...data.municipalities.map((m) => ({ value: m.id, label: m.name }))]}
          />
        </div>
        <Checkbox label={t.publishedField} help={t.publishedHelp} checked={published} onChange={(e) => setPublished(e.target.checked)} />
      </Section>
      {LANGS.map((lang) => (
        <fieldset key={lang} className="lang-fieldset" lang={lang}>
          <legend>{fmt(t.langText, { lang: LANG_NAMES[lang] })}</legend>
          <TextField
            label={t.titleField}
            value={draft.title[lang]}
            onChange={(e) => setLangText('title', lang, e.target.value)}
            error={lang === 'en' ? errorText('title') : undefined}
            required={lang === 'en'}
          />
          <TextArea
            label={t.summaryField}
            value={draft.summary[lang]}
            onChange={(e) => setLangText('summary', lang, e.target.value)}
            error={lang === 'en' ? errorText('summary') : undefined}
            required={lang === 'en'}
            rows={3}
          />
          <TextArea label={t.stepsField} help={t.stepsHelp} value={steps[lang]} onChange={(e) => setSteps((s) => ({ ...s, [lang]: e.target.value }))} rows={5} />
        </fieldset>
      ))}
      <Section title={t.linkedSources}>
        {linked.length === 0 ? (
          <EmptyState title={t.noLinked} />
        ) : (
          <ul className="linked-sources">
            {linked.map((s) => (
              <li key={s.id}>
                <span>
                  {s.title} · {s.publisher}
                </span>
                <Button variant="text" onClick={() => setSourceIds((ids) => ids.filter((x) => x !== s.id))} aria-label={fmt(t.removeSource, { title: s.title })}>
                  {t.remove}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {unlinked.length > 0 && (
          <div className="filter-row">
            <SelectField
              label={t.sourceToLink}
              value={toLink}
              onChange={(e) => setToLink(e.target.value)}
              options={[{ value: '', label: t.chooseSource }, ...unlinked.map((s) => ({ value: s.id, label: `${s.title} · ${s.publisher}` }))]}
            />
            <Button
              disabled={!toLink}
              onClick={() => {
                setSourceIds((ids) => [...ids, toLink])
                setToLink('')
              }}
            >
              {t.linkSource}
            </Button>
          </div>
        )}
      </Section>
      <div className="btn-row">
        <Button type="submit" variant="primary" disabled={busy}>
          {t.saveItem}
        </Button>
        <Link to="/admin/info">{t.backToInfo}</Link>
      </div>
    </form>
  )
}

/** FR-13: create (/admin/info/new) or edit an information page, its three languages and its sources. */
export default function AdminInfoEditPage() {
  const t = useStrings(strings)
  const { id = 'new' } = useParams()
  const location = useLocation()
  const justSaved = (location.state as { saved?: boolean } | null)?.saved === true
  const { data, error, loading, reload } = useQuery(() => loadEditor(id), [id])
  const missing = data && id !== 'new' && !data.item

  return (
    <>
      <AdminTop
        title={id === 'new' ? t.infoNewTitle : t.infoEditTitle}
        lede={t.infoEditLede}
        parent={{ label: t.infoTitle, to: '/admin/info' }}
      />
      {loading && !data && <Loading />}
      {error && <ErrorState onRetry={reload} />}
      {missing && <EmptyState title={t.itemNotFound} action={<Link to="/admin/info">{t.backToInfo}</Link>} />}
      {data && !missing && !loading && <InfoForm key={id} id={id} data={data} justSaved={justSaved} />}
    </>
  )
}

import { useState, type FormEvent } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Info } from 'lucide-react'
import { oldestCheckedDate } from '../../domain/info'
import { formatDate } from '../../shared/format'
import { fmt, locList, useLoc, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { topicStyle } from '../../shared/topics'
import { Badge, Banner, Breadcrumbs, Button, ErrorState, Loading, PageHeader, Section, SourceLine, TextArea, TopicIcon } from '../../shared/ui'
import { useQuery } from '../../shared/useQuery'
import { useSession } from '../../state/session'
import { useUi } from '../../state/ui'
import { InfoNotFound } from './InfoNotFound'
import { ExternalLink } from './parts'
import { loadStaleAfterDays } from './queries'
import { strings } from './strings'
import './info.css'

async function loadItem(slug: string, userId: string | null) {
  const item = await supabase
    .from('info_items')
    .select(
      'id, area_id, title, summary, steps, kind, info_areas(title), info_item_sources(sort, info_sources(id, title, publisher, url, kind, last_checked))',
    )
    .eq('slug', slug)
    .order('sort', { referencedTable: 'info_item_sources' })
    .maybeSingle()
    .then(unwrap)
  if (!item) return null
  const [tasks, saved, staleAfter] = await Promise.all([
    supabase.from('checklist_tasks').select('id, title').eq('info_item_id', item.id).order('sort').then(unwrap),
    userId ? supabase.from('saved_items').select('info_item_id').eq('info_item_id', item.id).maybeSingle().then(unwrap) : null,
    loadStaleAfterDays(),
  ])
  return { item, tasks, saved: Boolean(saved), staleAfter }
}

export default function InfoItemPage() {
  const { slug = '' } = useParams()
  // A new slug starts a fresh view (saved state, report form).
  return <ItemView key={slug} slug={slug} />
}

function ItemView({ slug }: { slug: string }) {
  const t = useStrings(strings)
  const loc = useLoc()
  const lang = useUi((s) => s.lang)
  const userId = useSession((s) => s.user?.id ?? null)
  const { data, error, loading, reload } = useQuery(() => loadItem(slug, userId), [slug, userId])

  if (error) return <ErrorState onRetry={reload} />
  if (loading || data === undefined) return <Loading />
  if (!data) return <InfoNotFound />

  const { item, tasks, staleAfter } = data
  const sources = item.info_item_sources.map((s) => s.info_sources)
  const checked = oldestCheckedDate(sources)
  const steps = locList(item.steps, lang)
  const title = loc(item.title)
  const areaTitle = loc(item.info_areas.title)

  return (
    <>
      <Breadcrumbs
        items={[
          { label: t.indexTitle, to: '/info' },
          { label: areaTitle, to: `/info/${item.area_id}` },
          { label: title },
        ]}
      />
      <PageHeader
        title={title}
        meta={
          <Link to={`/info/${item.area_id}`} className="topic-kicker" style={topicStyle(item.area_id)}>
            <TopicIcon areaId={item.area_id} size={18} />
            {areaTitle}
          </Link>
        }
        lede={loc(item.summary)}
        actions={
          <>
            <Badge kind={item.kind} />
            {checked && <span>{fmt(t.lastChecked, { date: formatDate(checked, lang) })}</span>}
          </>
        }
      />
      <div className="split">
        <div className="stack-lg">
          {steps.length > 0 && (
            <Section title={t.whatToDo}>
              <ol className="steps">
                {steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </Section>
          )}
          <p className="applies-note">
            <Info aria-hidden size={20} />
            <span>{t.appliesNote}</span>
          </p>
          {tasks.length > 0 && (
            <Section title={t.relatedTasks}>
              <p>{t.relatedLede}</p>
              <ul>
                {tasks.map((task) => (
                  <li key={task.id}>{loc(task.title)}</li>
                ))}
              </ul>
              <p>
                <Link to="/checklist">{t.openChecklist}</Link>
              </p>
            </Section>
          )}
        </div>
        <aside className="stack">
          <section className="panel" aria-labelledby="official-links">
            <h2 id="official-links">{t.officialLinks}</h2>
            <ul className="info-sources">
              {sources.map((s) => (
                <li key={s.id}>
                  <p className="info-sources__title">
                    <ExternalLink href={s.url}>{s.title}</ExternalLink>
                    {s.kind === 'community' && <Badge kind="community" />}
                  </p>
                  <SourceLine publisher={s.publisher} url={s.url} checkedAt={s.last_checked} staleAfterDays={staleAfter} />
                </li>
              ))}
            </ul>
          </section>
          <ItemActions key={userId ?? 'guest'} itemId={item.id} initiallySaved={data.saved} />
        </aside>
      </div>
    </>
  )
}

function ItemActions({ itemId, initiallySaved }: { itemId: string; initiallySaved: boolean }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const { pathname } = useLocation()
  const userId = useSession((s) => s.user?.id ?? null)
  const [saved, setSaved] = useState(initiallySaved)
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [guestPrompt, setGuestPrompt] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportSent, setReportSent] = useState(false)

  async function toggleSaved() {
    if (!userId) return setGuestPrompt(true)
    setBusy(true)
    setSaveError(false)
    const { error } = saved
      ? await supabase.from('saved_items').delete().eq('user_id', userId).eq('info_item_id', itemId)
      : await supabase.from('saved_items').insert({ user_id: userId, info_item_id: itemId })
    setBusy(false)
    if (error) setSaveError(true)
    else setSaved(!saved)
  }

  return (
    <section className="panel" aria-labelledby="item-actions">
      <h2 id="item-actions">{t.actionsTitle}</h2>
      {guestPrompt && (
        <Banner tone="info">
          <p>
            {t.guestPrompt} <Link to={`/sign-in?next=${encodeURIComponent(pathname)}`}>{c.nav.signIn}</Link>
          </p>
        </Banner>
      )}
      {saveError && <Banner tone="error">{t.saveError}</Banner>}
      {saved && <p className="text-small">{t.savedNote}</p>}
      {reportSent && <Banner tone="success">{t.reportSent}</Banner>}
      <div className="btn-row">
        <Button onClick={() => void toggleSaved()} disabled={busy}>
          {saved ? t.unsave : t.save}
        </Button>
        {!reportSent && (
          <Button
            variant="text"
            aria-expanded={userId ? reportOpen : undefined}
            onClick={() => (userId ? setReportOpen(!reportOpen) : setGuestPrompt(true))}
          >
            {t.report}
          </Button>
        )}
      </div>
      {reportOpen && !reportSent && (
        <ReportForm
          itemId={itemId}
          onSent={() => {
            setReportSent(true)
            setReportOpen(false)
          }}
        />
      )}
    </section>
  )
}

function ReportForm({ itemId, onSent }: { itemId: string; onSent: () => void }) {
  const t = useStrings(strings)
  const [reason, setReason] = useState('')
  const [fieldError, setFieldError] = useState<string>()
  const [sendError, setSendError] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!reason.trim()) return setFieldError(t.reportRequired)
    setBusy(true)
    setSendError(false)
    const { error } = await supabase.from('reports').insert({ target_type: 'info_item', target_id: itemId, reason: reason.trim() })
    setBusy(false)
    if (error) setSendError(true)
    else onSent()
  }

  return (
    <form className="stack" onSubmit={(e) => void submit(e)} noValidate>
      {sendError && <Banner tone="error">{t.reportError}</Banner>}
      <TextArea
        label={t.reportLabel}
        help={t.reportHelp}
        error={fieldError}
        value={reason}
        maxLength={1000}
        onChange={(e) => {
          setReason(e.target.value)
          setFieldError(undefined)
        }}
      />
      <div className="btn-row">
        <Button type="submit" variant="primary" disabled={busy}>
          {t.sendReport}
        </Button>
      </div>
    </form>
  )
}

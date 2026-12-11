import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { activeChoices, choicesLabel, firstUnfinishedAreaId, groupTasksByArea, progress, type Choices } from '../../domain/checklist'
import { formatDateTime } from '../../shared/format'
import { fmt, useLoc, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { topicStyle } from '../../shared/topics'
import {
  Banner, Breadcrumbs, Button, Checkbox, DateBlock, EmptyState, ErrorState, LinkButton, Loading, PageHeader, ProgressBar, SourceLine,
  TopicIcon,
} from '../../shared/ui'
import { useQuery } from '../../shared/useQuery'
import { useOnboarding } from '../../state/onboarding'
import { useSession } from '../../state/session'
import { useUi } from '../../state/ui'
import { ExternalLink } from '../info/parts'
import { loadStaleAfterDays } from '../info/queries'
import { strings } from './strings'
import '../info/info.css'
import './checklist.css'

async function loadChecklist(ch: Choices, userId: string | null) {
  const [tasks, areas, municipality, done, staleAfter] = await Promise.all([
    supabase
      .rpc('checklist_for', { p_situation: ch.situation, p_stage: ch.stage, p_municipality: ch.municipalityId })
      .select('id, area_id, title, summary, info_sources(publisher, url, last_checked), info_items(slug, area_id)')
      .then(unwrap),
    supabase.from('info_areas').select('id, title').order('sort').then(unwrap),
    supabase.from('municipalities').select('name').eq('id', ch.municipalityId).maybeSingle().then(unwrap),
    userId ? supabase.from('user_checklist_tasks').select('task_id').then(unwrap) : [],
    loadStaleAfterDays(),
  ])
  return { tasks, areas, municipalityName: municipality?.name ?? ch.municipalityId, done: new Set(done.map((d) => d.task_id)), staleAfter }
}

export default function ChecklistPage() {
  const t = useStrings(strings)
  const loading = useSession((s) => s.loading)
  const profile = useSession((s) => s.profile)
  const guest = useOnboarding()
  const choices = activeChoices(profile, guest)

  return (
    <>
      <Breadcrumbs items={[{ label: t.title }]} />
      <PageHeader title={t.title} lede={t.lede} />
      {loading ? (
        <Loading />
      ) : choices ? (
        <ChecklistView key={`${choices.situation}|${choices.stage}|${choices.municipalityId}`} choices={choices} />
      ) : (
        <EmptyState title={t.emptyTitle} action={<LinkButton variant="primary" to="/start">{t.start}</LinkButton>}>
          <p>{t.emptyBody}</p>
        </EmptyState>
      )}
    </>
  )
}

function ChecklistView({ choices }: { choices: Choices }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const loc = useLoc()
  const userId = useSession((s) => s.user?.id ?? null)
  const { data, error, reload } = useQuery(() => loadChecklist(choices, userId), [userId])
  // Ticks made on this visit, over the saved ones (optimistic; rolled back on failure).
  const [overrides, setOverrides] = useState(new Map<string, boolean>())
  // null = default (only the first unfinished group open); frozen at the first interaction so groups do not jump.
  const [openIds, setOpenIds] = useState<Set<string> | null>(null)
  const [guestPromptFor, setGuestPromptFor] = useState<string | null>(null)
  const [saveError, setSaveError] = useState(false)
  const inFlight = useRef(new Set<string>())

  if (error) return <ErrorState onRetry={reload} />
  if (!data) return <Loading />

  const isDone = (id: string) => overrides.get(id) ?? data.done.has(id)
  const doneIds = new Set(data.tasks.filter((task) => isDone(task.id)).map((task) => task.id))
  const groups = groupTasksByArea(data.tasks, data.areas.map((a) => a.id))
  const defaultOpen = firstUnfinishedAreaId(groups, doneIds)
  const open = openIds ?? new Set(defaultOpen ? [defaultOpen] : [])
  const total = progress(data.tasks, doneIds)
  const areaTitle = (id: string) => loc(data.areas.find((a) => a.id === id)?.title)

  function toggleGroup(id: string) {
    const next = new Set(open)
    if (!next.delete(id)) next.add(id)
    setOpenIds(next)
  }

  async function toggleTask(id: string, checked: boolean) {
    if (inFlight.current.has(id)) return
    setOpenIds(open)
    setOverrides((m) => new Map(m).set(id, checked))
    if (!userId) return setGuestPromptFor(id)
    inFlight.current.add(id)
    setSaveError(false)
    const { error } = checked
      ? await supabase.from('user_checklist_tasks').insert({ user_id: userId, task_id: id })
      : await supabase.from('user_checklist_tasks').delete().eq('user_id', userId).eq('task_id', id)
    inFlight.current.delete(id)
    if (error) {
      setOverrides((m) => new Map(m).set(id, !checked))
      setSaveError(true)
    }
  }

  return (
    <div className="split checklist">
      <section className="panel checklist__summary" aria-labelledby="checklist-summary">
        <h2 id="checklist-summary">{t.summaryTitle}</h2>
        <ProgressBar value={total.done} max={total.total} label={fmt(t.progress, total)} />
        <p>
          {fmt(t.basedOn, { choices: choicesLabel([c.situation[choices.situation], data.municipalityName, c.stage[choices.stage]]) })}{' '}
          <Link to="/start">{t.changeAnswers}</Link>
        </p>
        <div>
          <Button variant="text" className="checklist__print" onClick={() => window.print()}>
            {t.print}
          </Button>
        </div>
      </section>

      <div className="checklist__main">
        {saveError && <Banner tone="error">{t.saveError}</Banner>}
        {groups.length === 0 ? (
          <EmptyState title={t.noTasksTitle} action={<Link to="/info">{t.browseInfo}</Link>}>
            <p>{t.noTasksBody}</p>
          </EmptyState>
        ) : (
          groups.map((g) => {
            const expanded = open.has(g.areaId)
            const count = progress(g.tasks, doneIds)
            return (
              <section key={g.areaId} className="checklist-group topic-accent" style={topicStyle(g.areaId)}>
                <h2 className="checklist-group__head">
                  <button type="button" aria-expanded={expanded} aria-controls={`group-${g.areaId}`} onClick={() => toggleGroup(g.areaId)}>
                    <TopicIcon areaId={g.areaId} size={20} />
                    <span className="checklist-group__title">{areaTitle(g.areaId)}</span>
                    <span className="checklist-group__count">{fmt(t.groupProgress, count)}</span>
                    <ChevronDown aria-hidden size={20} className="checklist-group__chevron" />
                  </button>
                </h2>
                <ul id={`group-${g.areaId}`} className="checklist-tasks" hidden={!expanded}>
                  {g.tasks.map((task) => {
                    const title = loc(task.title)
                    const source = task.info_sources
                    const item = task.info_items
                    return (
                      <li key={task.id} className="checklist-task">
                        <Checkbox
                          label={title}
                          help={loc(task.summary)}
                          checked={isDone(task.id)}
                          onChange={(e) => void toggleTask(task.id, e.target.checked)}
                        />
                        <div className="checklist-task__meta">
                          {source && (
                            <SourceLine publisher={source.publisher} url={source.url} checkedAt={source.last_checked} staleAfterDays={data.staleAfter} />
                          )}
                          <p className="cluster checklist-task__links">
                            {source && (
                              <ExternalLink href={source.url}>
                                {t.openOfficial}
                                <span className="visually-hidden">: {title}</span>
                              </ExternalLink>
                            )}
                            {item && (
                              <Link to={`/info/${item.area_id}/${item.slug}`}>
                                {t.readMore}
                                <span className="visually-hidden">: {title}</span>
                              </Link>
                            )}
                          </p>
                        </div>
                        {guestPromptFor === task.id && (
                          <Banner tone="info" title={t.guestTitle}>
                            <p>
                              {t.guestBody} <Link to="/sign-in?next=/checklist">{c.nav.signIn}</Link>
                            </p>
                          </Banner>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })
        )}
        <p className="applies-note">{t.footerNote}</p>
      </div>

      <EventsPanel choices={choices} />
    </div>
  )
}

/** Module A → Module B: upcoming events that fit these answers (welcome events first). */
function EventsPanel({ choices }: { choices: Choices }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const { data } = useQuery(
    async () =>
      supabase
        .rpc('recommended_events', { p_situation: choices.situation, p_municipality: choices.municipalityId, p_limit: 3 })
        .select('id, title, starts_at, format')
        .then(unwrap),
    [],
  )

  return (
    <section className="panel checklist__events" aria-labelledby="checklist-events">
      <h2 id="checklist-events">{t.eventsTitle}</h2>
      <p>{t.eventsLede}</p>
      {data && data.length === 0 && <p>{t.noEvents}</p>}
      {data && data.length > 0 && (
        <ul className="event-rows">
          {data.map((e) => (
            <li key={e.id} className="event-row">
              <DateBlock iso={e.starts_at} />
              <div>
                <p className="event-row__title">
                  <Link to={`/events/${e.id}`}>{e.title}</Link>
                </p>
                <p className="event-row__meta">
                  <span>{formatDateTime(e.starts_at, lang)}</span>
                  <span>{c.format[e.format]}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p>
        <Link to="/events">{t.allEvents}</Link>
      </p>
    </section>
  )
}

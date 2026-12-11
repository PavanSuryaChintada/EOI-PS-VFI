import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { formatTime } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Banner, Breadcrumbs, Button, ErrorState, Loading, PageHeader, Section, TextArea, TextField } from '../../shared/ui'
import { useSession } from '../../state/session'
import { useUi } from '../../state/ui'
import { errorKey, isLive, isPast } from '../../domain/events'
import { fetchEvent, fetchRegistration, fetchUpdates, useErrorText } from './api'
import { AttendeeList, ReportForm, UpdatesList } from './parts'
import { strings } from './strings'
import './events.css'

type Poll = { id: string; question: string; event_poll_options: { id: string; label: string; sort: number }[] }

function CheckIn({ eventId, checkedInAt, onDone }: { eventId: string; checkedInAt: string | null; onDone: () => void }) {
  const t = useStrings(strings)
  const lang = useUi((s) => s.lang)
  const errorText = useErrorText()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (checkedInAt) return <Banner tone="success">{fmt(t.live.checkedIn, { time: formatTime(checkedInAt, lang) })}</Banner>

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const res = await supabase.rpc('check_in', { p_event: eventId, p_code: code })
    setBusy(false)
    if (res.error) setError(errorText(res.error))
    else onDone()
  }
  return (
    <form className="checkin-form" onSubmit={submit} noValidate>
      <TextField label={t.live.code} help={t.live.checkInIntro} error={error ?? undefined} value={code} autoComplete="off" autoCapitalize="characters" required onChange={(e) => setCode(e.target.value)} />
      <Button type="submit" variant="primary" disabled={busy || !code.trim()}>
        {t.live.checkIn}
      </Button>
    </form>
  )
}

function Questions({ eventId, refreshKey }: { eventId: string; refreshKey: number }) {
  const t = useStrings(strings)
  const userId = useSession((s) => s.user?.id)
  const errorText = useErrorText()
  const [body, setBody] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const q = useQuery(
    async () => unwrap(await supabase.from('event_questions').select('id, author_id, author_name, body, answer, created_at').eq('event_id', eventId).order('created_at', { ascending: false })),
    [eventId, refreshKey],
  )

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!body.trim() || !userId) return
    setError(null)
    const res = await supabase.from('event_questions').insert({ event_id: eventId, author_id: userId, body: body.trim() })
    if (res.error) return setError(errorText(res.error))
    setBody('')
    setNotice(t.live.sent)
    q.reload()
  }

  return (
    <Section title={t.live.qa}>
      <form className="form-stack" onSubmit={submit} noValidate>
        <TextArea label={t.live.ask} help={t.live.askHelp} error={error ?? undefined} value={body} maxLength={1000} rows={3} onChange={(e) => setBody(e.target.value)} />
        <div className="btn-row">
          <Button type="submit" disabled={!body.trim()}>
            {t.live.send}
          </Button>
          {notice && <p role="status">{notice}</p>}
        </div>
      </form>
      {q.error ? (
        <ErrorState onRetry={q.reload} />
      ) : !q.data ? (
        <Loading />
      ) : q.data.length === 0 ? (
        <p className="text-muted">{t.live.noQuestions}</p>
      ) : (
        <ul className="plain-list question-list">
          {q.data.map((item) => (
            <li key={item.id}>
              <p className="question__author">{item.author_name}</p>
              <p>{item.body}</p>
              <div className="question__answer">
                <strong>{t.live.answer}: </strong>
                {item.answer ?? <span className="text-muted">{t.live.notAnswered}</span>}
              </div>
              {item.author_id !== userId && <ReportForm targetType="event_question" targetId={item.id} label={t.report.item} />}
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

/** Results as text plus a bar; the text carries the meaning (never colour alone). */
function PollResults({ pollId, refreshKey }: { pollId: string; refreshKey: number }) {
  const t = useStrings(strings)
  const q = useQuery(async () => {
    const res = await supabase.rpc('poll_results', { p_poll: pollId })
    if (res.error) throw new Error(res.error.message)
    return res.data
  }, [pollId, refreshKey])
  if (!q.data) return q.error ? <ErrorState onRetry={q.reload} /> : <Loading />
  const total = q.data.reduce((sum, r) => sum + r.votes, 0)
  return (
    <ul className="poll-results">
      {q.data.map((r) => {
        const pct = total ? Math.round((r.votes / total) * 100) : 0
        return (
          <li key={r.option_id}>
            <span className="poll-results__label">
              <span>{r.label}</span>
              <span>
                {r.votes === 1 ? t.live.oneVote : fmt(t.live.votes, { count: r.votes })} ({pct}%)
              </span>
            </span>
            <div className="poll-results__track" aria-hidden>
              <div className="poll-results__bar" style={{ width: `${pct}%` }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function PollItem({ poll, votedOption, onVoted, refreshKey }: { poll: Poll; votedOption: string | undefined; onVoted: () => void; refreshKey: number }) {
  const t = useStrings(strings)
  const userId = useSession((s) => s.user?.id)
  const errorText = useErrorText()
  const [choice, setChoice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [justVoted, setJustVoted] = useState(false)
  const options = [...poll.event_poll_options].sort((a, b) => a.sort - b.sort)

  if (votedOption)
    return (
      <div className="poll">
        <h3>{poll.question}</h3>
        {justVoted && <p role="status">{t.live.voted}</p>}
        <PollResults pollId={poll.id} refreshKey={refreshKey} />
      </div>
    )

  const vote = async (e: FormEvent) => {
    e.preventDefault()
    if (!choice) return setError(t.live.chooseOption)
    if (!userId) return
    const res = await supabase.from('event_poll_votes').insert({ poll_id: poll.id, user_id: userId, option_id: choice })
    if (res.error && errorKey(res.error) !== 'duplicate') return setError(errorText(res.error))
    if (res.error) setError(t.live.alreadyVoted)
    setJustVoted(true)
    onVoted()
  }

  return (
    <form className="poll" onSubmit={vote} noValidate>
      <fieldset className="poll__options" aria-describedby={error ? `poll-err-${poll.id}` : undefined}>
        <legend>{poll.question}</legend>
        {options.map((o) => (
          <div key={o.id} className="checkbox">
            <input id={`opt-${o.id}`} className="checkbox__input" type="radio" name={`poll-${poll.id}`} checked={choice === o.id} onChange={() => setChoice(o.id)} />
            <div className="checkbox__text">
              <label className="checkbox__label" htmlFor={`opt-${o.id}`}>
                {o.label}
              </label>
            </div>
          </div>
        ))}
      </fieldset>
      {error && (
        <p className="field__error" id={`poll-err-${poll.id}`} role="alert">
          {error}
        </p>
      )}
      <div className="btn-row">
        <Button type="submit">{t.live.vote}</Button>
      </div>
    </form>
  )
}

function Polls({ eventId, refreshKey }: { eventId: string; refreshKey: number }) {
  const t = useStrings(strings)
  const userId = useSession((s) => s.user?.id)
  const q = useQuery(async () => {
    const [polls, votes] = await Promise.all([
      supabase.from('event_polls').select('id, question, event_poll_options(id, label, sort)').eq('event_id', eventId).eq('open', true).order('created_at'),
      supabase.from('event_poll_votes').select('poll_id, option_id').eq('user_id', userId ?? ''),
    ])
    return { polls: unwrap(polls) as Poll[], votes: new Map(unwrap(votes).map((v) => [v.poll_id, v.option_id])) }
  }, [eventId, userId, refreshKey])
  return (
    <Section title={t.live.polls}>
      {q.error ? (
        <ErrorState onRetry={q.reload} />
      ) : !q.data ? (
        <Loading />
      ) : q.data.polls.length === 0 ? (
        <p className="text-muted">{t.live.noPolls}</p>
      ) : (
        q.data.polls.map((p) => <PollItem key={p.id} poll={p} votedOption={q.data?.votes.get(p.id)} onVoted={q.reload} refreshKey={refreshKey} />)
      )}
    </Section>
  )
}

/** During the event (FR-17): check-in, programme updates, Q&A, polls and networking. No websockets: Refresh reloads. */
export default function EventLivePage() {
  const { id = '' } = useParams()
  const t = useStrings(strings)
  const c = useStrings(common)
  const userId = useSession((s) => s.user?.id)
  const [tick, setTick] = useState(0)
  const q = useQuery(async () => {
    const [event, registration, updates] = await Promise.all([fetchEvent(id), fetchRegistration(id, userId), fetchUpdates(id)])
    return { event, registration, updates }
  }, [id, userId, tick])

  if (q.error) return <ErrorState onRetry={q.reload} />
  if (!q.data) return <Loading />
  const { event, registration, updates } = q.data
  const eventLink = (
    <p>
      <Link to={`/events/${id}`}>{t.live.backToEvent}</Link>
    </p>
  )
  if (!event) return <ErrorState title={t.detail.notFoundTitle} message={t.detail.notFoundBody} />

  const crumbs = [
    { label: c.nav.events, to: '/events' },
    { label: event.title, to: `/events/${id}` },
    { label: t.liveTitle },
  ]
  const registered = registration?.status === 'registered'
  const live = isLive(event)

  return (
    <>
      <Breadcrumbs items={crumbs} />
      <PageHeader
        title={event.title}
        meta={t.live.metaLabel}
        actions={
          <Button onClick={() => setTick((n) => n + 1)}>
            <RefreshCw aria-hidden size={18} />
            {t.live.refresh}
          </Button>
        }
      />
      {!registered ? (
        <div className="stack">
          <Banner tone="info">{t.live.notRegistered}</Banner>
          {eventLink}
        </div>
      ) : (
        <div className="stack-lg">
          {!live && <Banner tone="info">{isPast(event) ? t.live.ended : t.live.notOpenYet}</Banner>}
          {live && (
            <Section title={t.live.checkIn}>
              <CheckIn eventId={id} checkedInAt={registration.checked_in_at} onDone={() => setTick((n) => n + 1)} />
            </Section>
          )}
          {updates.length > 0 && (
            <Section title={t.detail.updates}>
              <UpdatesList updates={updates} />
            </Section>
          )}
          <Questions eventId={id} refreshKey={tick} />
          <Polls eventId={id} refreshKey={tick} />
          {event.networking_enabled && (
            <Section title={t.networking.title}>
              {registration.networking_opt_in ? (
                <AttendeeList eventId={id} refreshKey={tick} title={t.live.networking} />
              ) : (
                <p className="text-muted">{t.networking.empty}</p>
              )}
              <p>
                <Link to={`/events/${id}`}>{t.live.changeConsent}</Link>
              </p>
            </Section>
          )}
        </div>
      )}
    </>
  )
}

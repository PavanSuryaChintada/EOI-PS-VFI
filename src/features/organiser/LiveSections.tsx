import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { cleanPollOptions, formatRating, pollShares, POLL_MAX_OPTIONS, POLL_MIN_OPTIONS } from '../../domain/organiser'
import { formatTime } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Badge, Button, ErrorState, Loading, ProgressBar, TextArea, TextField } from '../../shared/ui'
import { useUi } from '../../state/ui'
import { useAction } from './hooks'
import { ActionError, ManageSection } from './parts'
import { strings } from './strings'

type Question = { id: string; author_name: string | null; body: string; answer: string | null; hidden: boolean; created_at: string }

export function QuestionsSection({ eventId }: { eventId: string }) {
  const t = useStrings(strings)
  const questions = useQuery(
    async () =>
      unwrap(
        await supabase.from('event_questions').select('id, author_name, body, answer, hidden, created_at').eq('event_id', eventId).order('created_at'),
      ),
    [eventId],
  )
  return (
    <ManageSection id="questions" title={t.manage.questions} help={t.manage.questionsHelp}>
      {questions.loading && !questions.data ? (
        <Loading />
      ) : questions.error ? (
        <ErrorState onRetry={questions.reload} />
      ) : !questions.data?.length ? (
        <p className="org-empty">{t.manage.noQuestions}</p>
      ) : (
        <ul className="org-list">
          {questions.data.map((q) => (
            <QuestionItem key={q.id} question={q} onSaved={questions.reload} />
          ))}
        </ul>
      )}
    </ManageSection>
  )
}

function QuestionItem({ question: q, onSaved }: { question: Question; onSaved: () => void }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const [answer, setAnswer] = useState(q.answer ?? '')
  const save = useAction()

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!(await save.run(() => supabase.rpc('answer_question', { p_question: q.id, p_answer: answer })))) onSaved()
  }

  return (
    <li>
      <span className="org-cell-meta">
        {fmt(t.manage.askedBy, { name: q.author_name || c.roles.user, time: formatTime(q.created_at, lang) })}
        {q.hidden && (
          <>
            {' '}
            <Badge kind="neutral">{t.manage.hidden}</Badge>
          </>
        )}
      </span>
      <p className="org-question">{q.body}</p>
      <form className="stack" onSubmit={onSubmit}>
        <ActionError error={save.error} />
        <TextArea label={q.answer ? t.manage.answer : t.manage.yourAnswer} maxLength={2000} rows={2} value={answer} onChange={(e) => setAnswer(e.target.value)} />
        <div className="btn-row">
          <Button type="submit" disabled={save.busy}>
            {t.manage.saveAnswer}
          </Button>
        </div>
      </form>
    </li>
  )
}

export function PollsSection({ eventId }: { eventId: string }) {
  const t = useStrings(strings)
  const polls = useQuery(
    async () => unwrap(await supabase.from('event_polls').select('id, question, open').eq('event_id', eventId).order('created_at')),
    [eventId],
  )
  const create = useAction()
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [errors, setErrors] = useState<{ question?: string; options?: string }>({})

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    const clean = cleanPollOptions(options)
    setErrors({ question: question.trim() ? undefined : t.manage.pollQuestionRequired, options: clean ? undefined : t.manage.pollOptionsError })
    if (!question.trim() || !clean) return
    const failed = await create.run(async () => {
      const poll = await supabase.from('event_polls').insert({ event_id: eventId, question: question.trim() }).select('id').single()
      if (poll.error) return poll
      const rows = clean.map((label, i) => ({ poll_id: poll.data.id, label, sort: i + 1 }))
      const opts = await supabase.from('event_poll_options').insert(rows)
      // A poll without options cannot be answered; remove it so a retry starts clean.
      if (opts.error) await supabase.from('event_polls').delete().eq('id', poll.data.id)
      return opts
    })
    if (!failed) {
      setQuestion('')
      setOptions(['', ''])
      polls.reload()
    }
  }

  return (
    <ManageSection id="polls" title={t.manage.polls}>
      {polls.error ? (
        <ErrorState onRetry={polls.reload} />
      ) : !polls.data?.length ? (
        !polls.loading && <p className="org-empty">{t.manage.noPolls}</p>
      ) : (
        <ul className="org-list">
          {polls.data.map((p) => (
            <PollItem key={p.id} poll={p} onClosed={polls.reload} />
          ))}
        </ul>
      )}
      <form className="stack org-subform" onSubmit={onCreate} noValidate>
        <ActionError error={create.error} />
        <TextField label={t.manage.pollQuestion} maxLength={300} value={question} onChange={(e) => setQuestion(e.target.value)} error={errors.question} />
        <fieldset className={errors.options ? 'stack org-group field--invalid' : 'stack org-group'} aria-describedby="poll-options-help">
          <legend className="visually-hidden">{t.manage.polls}</legend>
          <p className="field__help" id="poll-options-help">
            {errors.options ?? t.manage.pollOptionsHelp}
          </p>
          {options.map((o, i) => (
            <div className="org-option-row" key={i}>
              <TextField
                label={fmt(t.manage.pollOption, { n: i + 1 })}
                maxLength={200}
                value={o}
                onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))}
              />
              {options.length > POLL_MIN_OPTIONS && (
                <Button variant="text" onClick={() => setOptions(options.filter((_, j) => j !== i))}>
                  {t.form.remove}
                  <span className="visually-hidden">: {fmt(t.manage.pollOption, { n: i + 1 })}</span>
                </Button>
              )}
            </div>
          ))}
        </fieldset>
        <div className="btn-row">
          {options.length < POLL_MAX_OPTIONS && (
            <Button variant="text" onClick={() => setOptions([...options, ''])}>
              <Plus aria-hidden size={20} />
              {t.manage.addOption}
            </Button>
          )}
          <Button type="submit" disabled={create.busy}>
            {t.manage.createPoll}
          </Button>
        </div>
      </form>
    </ManageSection>
  )
}

function PollItem({ poll, onClosed }: { poll: { id: string; question: string; open: boolean }; onClosed: () => void }) {
  const t = useStrings(strings)
  const results = useQuery(async () => pollShares(unwrap(await supabase.rpc('poll_results', { p_poll: poll.id }))), [poll.id])
  const close = useAction()

  async function onClose() {
    if (!(await close.run(() => supabase.from('event_polls').update({ open: false }).eq('id', poll.id)))) onClosed()
  }

  return (
    <li className="stack">
      <div className="org-list__row">
        <h3>{poll.question}</h3>
        <Badge kind={poll.open ? 'verified' : 'neutral'}>{poll.open ? t.manage.pollOpen : t.manage.pollClosed}</Badge>
      </div>
      {results.error ? (
        <ErrorState onRetry={results.reload} />
      ) : (
        results.data && (
          <>
            <p className="org-cell-meta">{fmt(t.manage.totalVotes, { count: results.data.total })}</p>
            {results.data.options.map((o) => (
              <ProgressBar key={o.optionId} value={o.votes} max={results.data?.total ?? 0} label={`${o.label}: ${fmt(t.manage.optionResult, o)}`} />
            ))}
          </>
        )
      )}
      <ActionError error={close.error} />
      {poll.open && (
        <div className="btn-row">
          <Button disabled={close.busy} onClick={() => void onClose()}>
            {t.manage.closePoll}
          </Button>
        </div>
      )}
    </li>
  )
}

export function FeedbackSection({ eventId }: { eventId: string }) {
  const t = useStrings(strings)
  const lang = useUi((s) => s.lang)
  const summary = useQuery(async () => unwrap(await supabase.rpc('event_feedback_summary', { p_event: eventId }))[0] ?? null, [eventId])
  const s = summary.data
  const responses = Number(s?.responses ?? 0)

  return (
    <ManageSection id="feedback" title={t.manage.feedback} help={t.manage.feedbackNote}>
      {summary.loading && !s ? (
        <Loading />
      ) : summary.error ? (
        <ErrorState onRetry={summary.reload} />
      ) : !s || responses === 0 ? (
        <p className="org-empty">{t.manage.noFeedback}</p>
      ) : (
        <>
          <ul className="stat-grid org-stat-grid">
            <li>
              <span className="stat__value">{responses}</span>
              <span>{t.manage.responses}</span>
            </li>
            <li>
              <span className="stat__value">{s.avg_rating == null ? '–' : fmt(t.manage.ratingOf, { value: formatRating(Number(s.avg_rating), lang) })}</span>
              <span>{t.manage.average}</span>
            </li>
          </ul>
          {s.comments.length > 0 && (
            <>
              <h3>{t.manage.comments}</h3>
              <ul className="org-list">
                {s.comments.map((comment, i) => (
                  <li key={i}>
                    <blockquote className="org-quote">{comment}</blockquote>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </ManageSection>
  )
}

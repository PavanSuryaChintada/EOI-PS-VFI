import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CircleAlert } from 'lucide-react'
import { formatDateTime } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Banner, Breadcrumbs, Button, Checkbox, ErrorState, Loading, PageHeader, TextArea } from '../../shared/ui'
import { useSession } from '../../state/session'
import { useUi } from '../../state/ui'
import { errorKey, feedbackOpen } from '../../domain/events'
import { fetchGroups, suggestGroups } from '../communities/api'
import { GroupCard } from '../communities/GroupCard'
import { fetchEvent, fetchRegistration, fetchResources, useErrorText } from './api'
import { ExternalLink } from './parts'
import { strings } from './strings'
import './events.css'

/** After feedback: one resource from the event and one group suggestion, each labelled (05 §5.7). */
function FollowUpCards({ eventId }: { eventId: string }) {
  const t = useStrings(strings)
  const profile = useSession((s) => s.profile)
  const userId = useSession((s) => s.user?.id)
  const q = useQuery(async () => {
    const [resources, groups] = await Promise.all([fetchResources([eventId]), fetchGroups(userId)])
    const resource = resources.find((r) => r.kind === 'resource') ?? resources[0] ?? null
    const group = suggestGroups(groups, profile?.situation ?? null, profile?.municipality_id ?? null, 1)[0] ?? null
    return { resource, group }
  }, [eventId, userId, profile?.situation, profile?.municipality_id])
  if (!q.data || (!q.data.resource && !q.data.group)) return null
  const { resource, group } = q.data
  return (
    <section className="stack" aria-labelledby="follow-up">
      <h2 id="follow-up">{t.feedback.followUp}</h2>
      <ul className="follow-grid">
        {resource && (
          <li className="card card--accent group-card">
            <p className="eyebrow">{t.feedback.followResource}</p>
            <h3 className="card-title">
              <ExternalLink href={resource.url}>{resource.title}</ExternalLink>
            </h3>
            <p className="text-muted">{t.resourceKind[resource.kind]}</p>
          </li>
        )}
        {group && <GroupCard group={group} eyebrow={t.feedback.followGroup} />}
      </ul>
    </section>
  )
}

export default function FeedbackPage() {
  const { id = '' } = useParams()
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const userId = useSession((s) => s.user?.id)
  const errorText = useErrorText()

  const q = useQuery(async () => {
    const [event, registration, existing] = await Promise.all([
      fetchEvent(id),
      fetchRegistration(id, userId),
      userId ? supabase.from('event_feedback').select('event_id').eq('event_id', id).eq('user_id', userId).maybeSingle() : null,
    ])
    return { event, registered: registration?.status === 'registered', given: !!(existing && unwrap(existing)) }
  }, [id, userId])

  const [rating, setRating] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const [consent, setConsent] = useState(false)
  const [ratingError, setRatingError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  const crumbs = [{ label: c.nav.myEvents, to: '/my-events' }, { label: t.feedbackTitle }]
  if (q.error) return <ErrorState onRetry={q.reload} />
  if (!q.data) return <Loading />
  const { event, registered, given } = q.data
  const back = (
    <p>
      <Link to="/my-events">{t.feedback.backToMyEvents}</Link>
    </p>
  )

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!rating) return setRatingError(t.feedback.ratingRequired)
    if (!userId) return
    setBusy(true)
    setError(null)
    const res = await supabase
      .from('event_feedback')
      .insert({ event_id: id, user_id: userId, rating, comment: comment.trim() || null, consent_anonymous_use: consent })
    setBusy(false)
    if (!res.error) return setSaved(true)
    setError(errorKey(res.error) === 'duplicate' ? t.feedback.duplicate : errorText(res.error))
  }

  if (!event)
    return (
      <>
        <Breadcrumbs items={crumbs} />
        <PageHeader title={t.detail.notFoundTitle} lede={t.detail.notFoundBody} />
        {back}
      </>
    )

  let body
  if (saved || given)
    body = (
      <div className="stack-lg">
        <Banner tone="success">{saved ? t.feedback.thanks : t.feedback.duplicate}</Banner>
        <FollowUpCards eventId={id} />
        {back}
      </div>
    )
  else if (!registered) body = <Banner tone="info">{t.feedback.notRegistered}</Banner>
  else if (!feedbackOpen(event, registered)) body = <Banner tone="info">{fmt(t.feedback.notYet, { when: formatDateTime(event.ends_at, lang) })}</Banner>
  else
    body = (
      <form className="form-stack" onSubmit={submit} noValidate>
        <fieldset className="rating" aria-describedby={ratingError ? 'rating-error' : undefined}>
          <legend>{t.feedback.rating}</legend>
          {ratingError && (
            <p className="field__error" id="rating-error">
              <CircleAlert aria-hidden size={18} />
              {ratingError}
            </p>
          )}
          <div className="rating__options">
            {t.feedback.ratingLabels.map((label, i) => (
              <label key={label} className="rating__option">
                <input
                  type="radio"
                  name="rating"
                  value={i + 1}
                  checked={rating === i + 1}
                  onChange={() => {
                    setRating(i + 1)
                    setRatingError(null)
                  }}
                />
                <span className="rating__number">{i + 1}</span>
                <span className="rating__word">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <TextArea label={t.feedback.comment} help={t.feedback.commentHelp} value={comment} maxLength={2000} onChange={(e) => setComment(e.target.value)} />
        <Checkbox label={t.feedback.consent} help={t.feedback.consentHelp} checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        {error && <Banner tone="error">{error}</Banner>}
        <div className="btn-row">
          <Button type="submit" variant="primary" disabled={busy}>
            {t.feedback.submit}
          </Button>
        </div>
      </form>
    )

  return (
    <>
      <Breadcrumbs items={crumbs} />
      <PageHeader title={t.feedbackTitle} meta={event.title} lede={t.feedback.lede} />
      {body}
    </>
  )
}

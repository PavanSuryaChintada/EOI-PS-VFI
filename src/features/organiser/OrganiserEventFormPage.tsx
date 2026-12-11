import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import type { Enums, Tables } from '../../shared/db.types'
import {
  EMPTY_EVENT_FORM,
  EVENT_FIELDS,
  fromEvent,
  moveRow,
  saveStatus,
  toEventPayload,
  validateEventForm,
  type EventErrors,
  type EventField,
  type EventFormValues,
} from '../../domain/eventForm'
import { fmt, LANGS, useStrings } from '../../shared/i18n'
import { common, LANG_NAMES } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import {
  Banner,
  Breadcrumbs,
  Button,
  Checkbox,
  EmptyState,
  ErrorState,
  Loading,
  PageHeader,
  RadioCards,
  SelectField,
  TextArea,
  TextField,
} from '../../shared/ui'
import { useAction } from './hooks'
import { ActionError, CheckboxGroup, ErrorSummary } from './parts'
import { strings } from './strings'
import './organiser.css'

const FIELD_ID: Record<EventField, string> = {
  title: 'ev-title',
  summary: 'ev-summary',
  category: 'ev-category',
  municipalityId: 'ev-municipality',
  venue: 'ev-venue',
  onlineUrl: 'ev-online-url',
  startDate: 'ev-start-date',
  startTime: 'ev-start-time',
  endDate: 'ev-end-date',
  endTime: 'ev-end-time',
  capacity: 'ev-capacity',
  languages: 'ev-lang-en',
  externalTicketUrl: 'ev-ticket-url',
}

export default function OrganiserEventFormPage() {
  const t = useStrings(strings)
  const { id } = useParams()
  const organiserId = useQuery(async () => unwrap(await supabase.rpc('my_organiser_id')), [])
  const event = useQuery(async () => (id ? unwrap<Tables<'events'> | null>(await supabase.from('events').select('*').eq('id', id).maybeSingle()) : null), [id])
  const municipalities = useQuery(async () => unwrap(await supabase.from('municipalities').select('id, name').order('name')), [])

  const header = (
    <>
      <Breadcrumbs
        items={[
          { label: t.homeTitle, to: '/organiser' },
          ...(event.data ? [{ label: event.data.title, to: `/organiser/events/${event.data.id}` }] : []),
          { label: id ? t.editEventTitle : t.newEventTitle },
        ]}
      />
      <PageHeader title={id ? t.editEventTitle : t.newEventTitle} lede={event.data?.title ?? t.form.lede} />
    </>
  )
  const back = <Link to="/organiser">{t.form.backToOrganiser}</Link>

  if (organiserId.loading || event.loading || municipalities.loading) return <Loading />
  const loadError = organiserId.error ?? event.error ?? municipalities.error
  if (loadError) return <ErrorState onRetry={() => [organiserId, event, municipalities].forEach((q) => q.reload())} />
  if (!organiserId.data) {
    return (
      <>
        {header}
        <EmptyState title={t.form.noOrganiserTitle} action={back}>
          <p>{t.form.noOrganiserBody}</p>
        </EmptyState>
      </>
    )
  }
  if (id && !event.data) {
    return (
      <>
        {header}
        <EmptyState title={t.form.notFoundTitle} action={back}>
          <p>{t.form.notFoundBody}</p>
        </EmptyState>
      </>
    )
  }
  if (event.data?.status === 'cancelled') {
    return (
      <>
        {header}
        <Banner tone="info">{t.form.cancelledNote}</Banner>
      </>
    )
  }
  return (
    <>
      {header}
      <EventForm key={id ?? 'new'} organiserId={organiserId.data} event={event.data ?? null} municipalities={municipalities.data ?? []} />
    </>
  )
}

function FormGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <div className="card org-form-card">
      <fieldset className="stack">
        <legend className="org-legend">{legend}</legend>
        {children}
      </fieldset>
    </div>
  )
}

function EventForm({
  organiserId,
  event,
  municipalities,
}: {
  organiserId: string
  event: Tables<'events'> | null
  municipalities: { id: string; name: string }[]
}) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const navigate = useNavigate()
  const save = useAction()
  const [values, setValues] = useState<EventFormValues>(() => (event ? fromEvent(event) : EMPTY_EVENT_FORM))
  const [errors, setErrors] = useState<EventErrors>({})
  const [attempt, setAttempt] = useState(0)
  const summaryRef = useRef<HTMLDivElement>(null)
  const set = (patch: Partial<EventFormValues>) => setValues((v) => ({ ...v, ...patch }))
  const registered = event?.registered_count ?? 0

  useEffect(() => {
    if (attempt) summaryRef.current?.focus()
  }, [attempt])

  const message = (f: EventField) => {
    const key = errors[f]
    return key ? fmt(t.form.errors[key], { count: registered }) : undefined
  }
  const summary = EVENT_FIELDS.filter((f) => errors[f]).map((f) => ({ id: FIELD_ID[f], text: message(f) ?? '' }))

  async function submit(intent: 'submit' | 'draft') {
    const found = validateEventForm(values, { isNew: !event, now: new Date(), registeredCount: registered })
    setErrors(found)
    if (Object.keys(found).length) return setAttempt((n) => n + 1)
    const status = saveStatus(event?.status ?? null, intent)
    const payload = toEventPayload(values, status)
    let savedId: string | undefined
    const failed = await save.run(async () => {
      const res = event
        ? await supabase.from('events').update(payload).eq('id', event.id).select('id').single()
        : await supabase.from('events').insert({ ...payload, organiser_id: organiserId }).select('id').single()
      savedId = res.data?.id
      return res
    })
    if (!failed && savedId) navigate(`/organiser/events/${savedId}`, { state: { saved: status } })
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void submit('submit')
  }
  const setAgenda = (i: number, patch: Partial<EventFormValues['agenda'][number]>) =>
    set({ agenda: values.agenda.map((r, j) => (j === i ? { ...r, ...patch } : r)) })
  const toggle = <T extends string>(list: T[], value: T, on: boolean) => (on ? [...list, value] : list.filter((v) => v !== value))
  const onSite = values.format !== 'online'
  const online = values.format !== 'on_site'

  return (
    <form className="stack-lg org-form" onSubmit={onSubmit} noValidate>
      {summary.length > 0 && <ErrorSummary ref={summaryRef} title={t.form.errorSummary} items={summary} />}
      {event?.status === 'approved' && (
        <Banner tone="warning" title={t.form.approvedWarning}>
          {t.form.approvedWarningBody}
        </Banner>
      )}
      {event?.status === 'rejected' && (
        <Banner tone="warning" title={t.form.rejectedTitle}>
          {event.review_note && <p>{fmt(t.home.reviewNote, { note: event.review_note })}</p>}
          <p>{t.form.rejectedBody}</p>
        </Banner>
      )}

      <FormGroup legend={t.form.aboutTitle}>
        <TextField
          id={FIELD_ID.title}
          label={t.form.title}
          help={t.form.titleHelp}
          maxLength={140}
          value={values.title}
          onChange={(e) => set({ title: e.target.value })}
          error={message('title')}
        />
        <TextArea
          id={FIELD_ID.summary}
          label={t.form.summary}
          help={t.form.summaryHelp}
          maxLength={300}
          rows={3}
          value={values.summary}
          onChange={(e) => set({ summary: e.target.value })}
          error={message('summary')}
        />
        <TextArea label={t.form.description} maxLength={5000} rows={6} value={values.description} onChange={(e) => set({ description: e.target.value })} />
        <SelectField
          id={FIELD_ID.category}
          label={t.form.category}
          value={values.category}
          onChange={(e) => set({ category: e.target.value as EventFormValues['category'] })}
          error={message('category')}
          options={[{ value: '', label: t.form.chooseCategory }, ...Object.entries(c.category).map(([value, label]) => ({ value, label }))]}
        />
      </FormGroup>

      <FormGroup legend={t.form.agendaTitle}>
        <p className="field__help">{t.form.agendaHelp}</p>
        <ol className="org-agenda">
          {values.agenda.map((row, i) => (
            <li key={i}>
              <fieldset className="org-agenda__row">
                <legend className="visually-hidden">{fmt(t.form.agendaRow, { n: i + 1 })}</legend>
                <TextField
                  className="org-agenda__time"
                  label={t.form.agendaTime}
                  maxLength={20}
                  value={row.time}
                  onChange={(e) => setAgenda(i, { time: e.target.value })}
                />
                <TextField label={t.form.agendaItem} maxLength={200} value={row.title} onChange={(e) => setAgenda(i, { title: e.target.value })} />
                <div className="org-agenda__buttons">
                  <Button variant="text" disabled={i === 0} onClick={() => set({ agenda: moveRow(values.agenda, i, -1) })}>
                    {t.form.moveUp}
                  </Button>
                  <Button variant="text" disabled={i === values.agenda.length - 1} onClick={() => set({ agenda: moveRow(values.agenda, i, 1) })}>
                    {t.form.moveDown}
                  </Button>
                  <Button variant="text" onClick={() => set({ agenda: values.agenda.filter((_, j) => j !== i) })}>
                    {t.form.remove}
                  </Button>
                </div>
              </fieldset>
            </li>
          ))}
        </ol>
        <div>
          <Button onClick={() => set({ agenda: [...values.agenda, { time: '', title: '' }] })}>
            <Plus aria-hidden size={20} />
            {t.form.addAgenda}
          </Button>
        </div>
      </FormGroup>

      <FormGroup legend={t.form.placeTitle}>
        <RadioCards
          legend={t.form.format}
          name="format"
          value={values.format}
          onChange={(format) => set({ format })}
          options={(['on_site', 'online', 'hybrid'] as const).map((value) => ({ value, title: c.format[value] }))}
        />
        {onSite && (
          <>
            <SelectField
              id={FIELD_ID.municipalityId}
              label={t.form.municipality}
              value={values.municipalityId}
              onChange={(e) => set({ municipalityId: e.target.value })}
              error={message('municipalityId')}
              options={[{ value: '', label: t.form.chooseMunicipality }, ...municipalities.map((m) => ({ value: m.id, label: m.name }))]}
            />
            <TextField
              id={FIELD_ID.venue}
              label={t.form.venue}
              maxLength={200}
              value={values.venue}
              onChange={(e) => set({ venue: e.target.value })}
              error={message('venue')}
            />
            <TextField label={t.form.address} maxLength={300} autoComplete="off" value={values.address} onChange={(e) => set({ address: e.target.value })} />
          </>
        )}
        {online && (
          <TextField
            id={FIELD_ID.onlineUrl}
            label={t.form.onlineUrl}
            help={t.form.urlHelp}
            type="url"
            inputMode="url"
            value={values.onlineUrl}
            onChange={(e) => set({ onlineUrl: e.target.value })}
            error={message('onlineUrl')}
          />
        )}
      </FormGroup>

      <FormGroup legend={t.form.timeTitle}>
        <p className="field__help">{t.form.timeHelp}</p>
        <div className="org-grid-2">
          <TextField
            id={FIELD_ID.startDate}
            label={t.form.startDate}
            type="date"
            value={values.startDate}
            onChange={(e) => set({ startDate: e.target.value, endDate: values.endDate || e.target.value })}
            error={message('startDate')}
          />
          <TextField
            id={FIELD_ID.startTime}
            label={t.form.startTime}
            inputMode="numeric"
            placeholder="18:00"
            maxLength={5}
            value={values.startTime}
            onChange={(e) => set({ startTime: e.target.value })}
            error={message('startTime')}
          />
          <TextField
            id={FIELD_ID.endDate}
            label={t.form.endDate}
            type="date"
            value={values.endDate}
            onChange={(e) => set({ endDate: e.target.value })}
            error={message('endDate')}
          />
          <TextField
            id={FIELD_ID.endTime}
            label={t.form.endTime}
            inputMode="numeric"
            placeholder="20:00"
            maxLength={5}
            value={values.endTime}
            onChange={(e) => set({ endTime: e.target.value })}
            error={message('endTime')}
          />
        </div>
        <TextField
          id={FIELD_ID.capacity}
          className="org-narrow"
          label={t.form.capacity}
          help={registered ? fmt(t.form.capacityHelpEdit, { count: registered }) : undefined}
          type="number"
          inputMode="numeric"
          min={Math.max(1, registered)}
          max={100000}
          value={values.capacity}
          onChange={(e) => set({ capacity: e.target.value })}
          error={message('capacity')}
        />
      </FormGroup>

      <FormGroup legend={t.form.audienceTitle}>
        <CheckboxGroup legend={t.form.languages} error={message('languages')}>
          {LANGS.map((lang) => (
            <Checkbox
              key={lang}
              id={`ev-lang-${lang}`}
              label={LANG_NAMES[lang]}
              checked={values.languages.includes(lang)}
              onChange={(e) => set({ languages: toggle(values.languages, lang, e.target.checked) })}
            />
          ))}
        </CheckboxGroup>
        <CheckboxGroup legend={t.form.audience} help={t.form.audienceHelp}>
          {(Object.keys(c.situation) as Enums<'situation_kind'>[]).map((s) => (
            <Checkbox
              key={s}
              label={c.situation[s]}
              checked={values.audience.includes(s)}
              onChange={(e) => set({ audience: toggle(values.audience, s, e.target.checked) })}
            />
          ))}
        </CheckboxGroup>
      </FormGroup>

      <FormGroup legend={t.form.accessTitle}>
        <Checkbox label={t.form.stepFree} help={t.form.stepFreeHelp} checked={values.stepFree} onChange={(e) => set({ stepFree: e.target.checked })} />
        <TextArea
          label={t.form.accessibilityNotes}
          help={t.form.accessibilityHelp}
          maxLength={1000}
          rows={3}
          value={values.accessibilityNotes}
          onChange={(e) => set({ accessibilityNotes: e.target.value })}
        />
      </FormGroup>

      <FormGroup legend={t.form.practicalTitle}>
        <TextArea label={t.form.preparation} maxLength={2000} rows={3} value={values.preparation} onChange={(e) => set({ preparation: e.target.value })} />
        <TextField label={t.form.priceNote} help={t.form.priceHelp} maxLength={200} value={values.priceNote} onChange={(e) => set({ priceNote: e.target.value })} />
        <TextField
          id={FIELD_ID.externalTicketUrl}
          label={t.form.ticketUrl}
          help={t.form.ticketHelp}
          type="url"
          inputMode="url"
          value={values.externalTicketUrl}
          onChange={(e) => set({ externalTicketUrl: e.target.value })}
          error={message('externalTicketUrl')}
        />
        <Checkbox
          label={t.form.networking}
          help={t.form.networkingHelp}
          checked={values.networkingEnabled}
          onChange={(e) => set({ networkingEnabled: e.target.checked })}
        />
      </FormGroup>

      <ActionError error={save.error} />
      <div className="btn-row">
        <Button type="submit" variant="primary" disabled={save.busy}>
          {save.busy ? t.form.saving : t.form.submit}
        </Button>
        {event?.status !== 'approved' && (
          <Button disabled={save.busy} onClick={() => void submit('draft')}>
            {t.form.saveDraft}
          </Button>
        )}
        <Link to={event ? `/organiser/events/${event.id}` : '/organiser'}>{c.actions.cancel}</Link>
      </div>
    </form>
  )
}

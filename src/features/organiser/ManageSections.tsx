import { useState, type FormEvent } from 'react'
import type { Enums } from '../../shared/db.types'
import { isHttpsUrl } from '../../domain/eventForm'
import { formatDateTime, formatTime } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Badge, Banner, Button, Checkbox, DataTable, ErrorState, Loading, ProgressBar, SelectField, TextArea, TextField } from '../../shared/ui'
import { useUi } from '../../state/ui'
import { useAction } from './hooks'
import { ActionError, ManageSection } from './parts'
import { strings } from './strings'

export function RegistrationsSection({ eventId }: { eventId: string }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const regs = useQuery(async () => unwrap(await supabase.rpc('event_registrants', { p_event: eventId })), [eventId])
  const mark = useAction()
  const rows = (regs.data ?? []).filter((r) => r.status === 'registered')
  const checkedIn = rows.filter((r) => r.checked_in_at).length

  async function onMark(userId: string) {
    if (!(await mark.run(() => supabase.rpc('organiser_mark_checked_in', { p_event: eventId, p_user: userId })))) regs.reload()
  }

  return (
    <ManageSection id="registrations" title={t.manage.registrations} help={t.manage.registrationsNote}>
      <ActionError error={mark.error} />
      {regs.loading && !regs.data ? (
        <Loading />
      ) : regs.error ? (
        <ErrorState onRetry={regs.reload} />
      ) : !rows.length ? (
        <p className="org-empty">{t.manage.noRegistrations}</p>
      ) : (
        <>
          <ProgressBar
            value={checkedIn}
            max={rows.length}
            label={`${t.manage.colCheckedIn}: ${fmt(t.home.seats, { registered: checkedIn, capacity: rows.length })}`}
          />
          <DataTable
            caption={t.manage.registrationsCaption}
            rows={rows}
            rowKey={(r) => r.user_id}
            columns={[
              { header: t.manage.colName, rowHeader: true, cell: (r) => r.display_name || c.roles.user },
              { header: t.manage.colRegisteredAt, cell: (r) => <span className="org-nowrap">{formatDateTime(r.registered_at, lang)}</span> },
              {
                header: t.manage.colCheckedIn,
                cell: (r) =>
                  r.checked_in_at ? (
                    fmt(t.manage.checkedInAt, { time: formatTime(r.checked_in_at, lang) })
                  ) : (
                    <Button
                      className="org-nowrap"
                      disabled={mark.busy}
                      onClick={() => void onMark(r.user_id)}
                      aria-label={fmt(t.manage.markCheckedInFor, { name: r.display_name || c.roles.user })}
                    >
                      {t.manage.markCheckedIn}
                    </Button>
                  ),
              },
            ]}
          />
        </>
      )}
    </ManageSection>
  )
}

export function UpdatesSection({ eventId }: { eventId: string }) {
  const t = useStrings(strings)
  const lang = useUi((s) => s.lang)
  const updates = useQuery(
    async () =>
      unwrap(await supabase.from('event_updates').select('id, body, created_at').eq('event_id', eventId).order('created_at', { ascending: false })),
    [eventId],
  )
  const send = useAction()
  const [body, setBody] = useState('')
  const [missing, setMissing] = useState(false)
  const [sent, setSent] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSent(false)
    setMissing(!body.trim())
    if (!body.trim()) return
    if (!(await send.run(() => supabase.from('event_updates').insert({ event_id: eventId, body: body.trim() })))) {
      setBody('')
      setSent(true)
      updates.reload()
    }
  }

  return (
    <ManageSection id="updates" title={t.manage.updates}>
      <form className="stack" onSubmit={onSubmit} noValidate>
        {sent && <Banner tone="success">{t.manage.updateSent}</Banner>}
        <ActionError error={send.error} />
        <TextArea
          id="update-body"
          label={t.manage.updateLabel}
          help={t.manage.updateHelp}
          maxLength={2000}
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          error={missing ? t.manage.updateRequired : undefined}
        />
        <div className="btn-row">
          <Button type="submit" disabled={send.busy}>
            {t.manage.sendUpdate}
          </Button>
        </div>
      </form>
      {updates.error ? (
        <ErrorState onRetry={updates.reload} />
      ) : !updates.data?.length ? (
        !updates.loading && <p className="org-empty">{t.manage.noUpdates}</p>
      ) : (
        <ul className="org-list">
          {updates.data.map((u) => (
            <li key={u.id}>
              <span className="org-cell-meta">{formatDateTime(u.created_at, lang)}</span>
              <p>{u.body}</p>
            </li>
          ))}
        </ul>
      )}
    </ManageSection>
  )
}

type ResourceKind = Enums<'resource_kind'>
const RESOURCE_KINDS: ResourceKind[] = ['resource', 'presentation', 'recording', 'certificate']

export function ResourcesSection({ eventId }: { eventId: string }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const resources = useQuery(
    async () => unwrap(await supabase.from('event_resources').select('id, kind, title, url').eq('event_id', eventId).order('created_at')),
    [eventId],
  )
  const act = useAction()
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [kind, setKind] = useState<ResourceKind>('resource')
  const [consent, setConsent] = useState(false)
  const [errors, setErrors] = useState<{ title?: string; url?: string; consent?: string }>({})

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const found = {
      title: title.trim() ? undefined : t.form.errors.titleRequired,
      url: isHttpsUrl(url) ? undefined : t.form.errors.httpsUrl,
      consent: kind === 'recording' && !consent ? t.manage.consentRequired : undefined,
    }
    setErrors(found)
    if (found.title || found.url || found.consent) return
    const row = { event_id: eventId, kind, title: title.trim(), url: url.trim(), consent_confirmed: kind === 'recording' && consent }
    if (!(await act.run(() => supabase.from('event_resources').insert(row)))) {
      setTitle('')
      setUrl('')
      setConsent(false)
      resources.reload()
    }
  }

  async function onDelete(id: string) {
    if (!(await act.run(() => supabase.from('event_resources').delete().eq('id', id)))) resources.reload()
  }

  return (
    <ManageSection id="resources" title={t.manage.resources} help={t.manage.resourcesHelp}>
      <ActionError error={act.error} />
      {resources.error ? (
        <ErrorState onRetry={resources.reload} />
      ) : !resources.data?.length ? (
        !resources.loading && <p className="org-empty">{t.manage.noResources}</p>
      ) : (
        <ul className="org-list">
          {resources.data.map((r) => (
            <li key={r.id} className="org-list__row">
              <span>
                <Badge kind="neutral">{t.manage.resourceKinds[r.kind]}</Badge>{' '}
                <a href={r.url} target="_blank" rel="noreferrer">
                  {r.title}
                </a>
              </span>
              <Button variant="text" disabled={act.busy} onClick={() => void onDelete(r.id)} aria-label={fmt(t.manage.deleteResource, { title: r.title })}>
                {c.actions.delete}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form className="stack org-subform" onSubmit={onSubmit} noValidate>
        <SelectField
          label={t.manage.resourceKind}
          value={kind}
          onChange={(e) => setKind(e.target.value as ResourceKind)}
          options={RESOURCE_KINDS.map((k) => ({ value: k, label: t.manage.resourceKinds[k] }))}
        />
        <TextField label={t.manage.resourceTitle} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} />
        <TextField
          label={t.manage.resourceUrl}
          help={t.form.urlHelp}
          type="url"
          inputMode="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          error={errors.url}
        />
        {kind === 'recording' && (
          <div className={errors.consent ? 'field--invalid' : undefined}>
            <Checkbox label={t.manage.consent} checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            {errors.consent && <p className="field__error">{errors.consent}</p>}
          </div>
        )}
        <div className="btn-row">
          <Button type="submit" disabled={act.busy}>
            {t.manage.addResource}
          </Button>
        </div>
      </form>
    </ManageSection>
  )
}

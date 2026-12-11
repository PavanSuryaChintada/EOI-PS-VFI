import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import type { Tables } from '../../shared/db.types'
import { formatDateTime, formatTime, TIME_ZONE_LABEL } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Banner, Breadcrumbs, Button, EmptyState, ErrorState, LinkButton, Loading, PageHeader, ProgressBar } from '../../shared/ui'
import { useUi } from '../../state/ui'
import { useAction } from './hooks'
import { FeedbackSection, PollsSection, QuestionsSection } from './LiveSections'
import { RegistrationsSection, ResourcesSection, UpdatesSection } from './ManageSections'
import { ActionError, ConfirmDialog, ManageSection, StatusBadge } from './parts'
import { strings } from './strings'
import './organiser.css'

export default function OrganiserEventManagePage() {
  const t = useStrings(strings)
  const { id = '' } = useParams()
  const saved = (useLocation().state as { saved?: 'pending' | 'draft' } | null)?.saved
  const event = useQuery(async () => unwrap<Tables<'events'> | null>(await supabase.from('events').select('*').eq('id', id).maybeSingle()), [id])

  if (event.loading && !event.data) return <Loading />
  if (event.error) return <ErrorState onRetry={event.reload} />
  const e = event.data
  if (!e) {
    return (
      <>
        <Breadcrumbs items={[{ label: t.homeTitle, to: '/organiser' }, { label: t.manageTitle }]} />
        <PageHeader title={t.form.notFoundTitle} />
        <EmptyState title={t.form.notFoundTitle} action={<Link to="/organiser">{t.form.backToOrganiser}</Link>}>
          <p>{t.form.notFoundBody}</p>
        </EmptyState>
      </>
    )
  }
  return <Manage event={e} saved={saved} onChanged={event.reload} />
}

function Manage({ event: e, saved, onChanged }: { event: Tables<'events'>; saved?: 'pending' | 'draft'; onChanged: () => void }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const code = useQuery(
    async () => unwrap<{ code: string } | null>(await supabase.from('event_checkin_codes').select('code').eq('event_id', e.id).maybeSingle())?.code ?? null,
    [e.id],
  )
  const live = e.status === 'approved' || e.status === 'cancelled'
  const sections = [
    { id: 'overview', label: t.manage.overview },
    ...(live
      ? [
          { id: 'registrations', label: t.manage.registrations },
          { id: 'updates', label: t.manage.updates },
          { id: 'resources', label: t.manage.resources },
          { id: 'questions', label: t.manage.questions },
          { id: 'polls', label: t.manage.polls },
          { id: 'feedback', label: t.manage.feedback },
        ]
      : []),
    ...(e.status === 'approved' ? [{ id: 'cancel', label: t.manage.dangerTitle }] : []),
  ]
  const where = e.format === 'online' ? t.manage.online : [e.venue, e.address].filter(Boolean).join(', ')

  return (
    <>
      <Breadcrumbs items={[{ label: t.homeTitle, to: '/organiser' }, { label: e.title }]} />
      <PageHeader
        title={e.title}
        meta={<StatusBadge status={e.status} />}
        actions={
          e.status !== 'cancelled' && (
            <LinkButton to={`/organiser/events/${e.id}/edit`} variant="primary">
              {t.manage.editEvent}
            </LinkButton>
          )
        }
      />
      <div className="split org-manage">
        <aside className="panel org-panel" aria-label={t.manage.overview}>
          <div>
            <p className="org-panel__label">{t.manage.status}</p>
            <StatusBadge status={e.status} />
          </div>
          <ProgressBar
            value={e.registered_count}
            max={e.capacity}
            label={fmt(t.manage.seatsTaken, { registered: e.registered_count, capacity: e.capacity })}
          />
          {live && code.data && (
            <div>
              <p className="org-panel__label">{t.manage.checkinCode}</p>
              <p className="org-code">{code.data}</p>
              <p className="text-small">{t.manage.checkinHelp}</p>
            </div>
          )}
          <nav aria-label={t.manage.onThisPage}>
            <p className="org-panel__label">{t.manage.onThisPage}</p>
            <ul className="org-toc">
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>{s.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="org-manage__main">
          {saved && <Banner tone="success">{saved === 'pending' ? t.manage.savedPending : t.manage.savedDraft}</Banner>}
          {e.status === 'cancelled' && <Banner tone="info">{t.manage.cancelledDone}</Banner>}
          {e.review_note && (e.status === 'rejected' || e.status === 'pending') && (
            <Banner tone="warning">{fmt(t.manage.reviewNote, { note: e.review_note })}</Banner>
          )}

          <ManageSection id="overview" title={t.manage.overview}>
            <dl className="org-facts">
              <dt>{t.manage.when}</dt>
              <dd>
                {formatDateTime(e.starts_at, lang)} – {formatTime(e.ends_at, lang)}{' '}
                <span className="text-muted">({fmt(c.timeZoneNote, { zone: TIME_ZONE_LABEL })})</span>
              </dd>
              <dt>{t.manage.where}</dt>
              <dd>
                {where}
                {e.format === 'hybrid' && ` · ${t.manage.online}`}
              </dd>
              <dt>{t.form.category}</dt>
              <dd>{c.category[e.category]}</dd>
            </dl>
            {e.status === 'approved' && (
              <p>
                <Link to={`/events/${e.id}`}>{t.manage.publicPage}</Link>
              </p>
            )}
          </ManageSection>

          {live ? (
            <>
              <RegistrationsSection eventId={e.id} />
              <UpdatesSection eventId={e.id} />
              <ResourcesSection eventId={e.id} />
              <QuestionsSection eventId={e.id} />
              <PollsSection eventId={e.id} />
              <FeedbackSection eventId={e.id} />
            </>
          ) : (
            <Banner tone="info">{t.manage.notOpenYet}</Banner>
          )}
          {e.status === 'approved' && <DangerZone event={e} onCancelled={onChanged} />}
        </div>
      </div>
    </>
  )
}

function DangerZone({ event: e, onCancelled }: { event: Tables<'events'>; onCancelled: () => void }) {
  const t = useStrings(strings)
  const [open, setOpen] = useState(false)
  const cancel = useAction()

  async function onConfirm() {
    const failed = await cancel.run(() => supabase.rpc('cancel_event', { p_event: e.id }))
    setOpen(false)
    if (!failed) onCancelled()
  }

  return (
    <ManageSection id="cancel" title={t.manage.dangerTitle}>
      <div className="org-danger stack">
        <p>{t.manage.dangerBody}</p>
        <ActionError error={cancel.error} />
        <div className="btn-row">
          <Button variant="danger" onClick={() => setOpen(true)}>
            {t.manage.cancelEvent}
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={open}
        title={t.manage.confirmTitle}
        body={fmt(t.manage.confirmBody, { count: e.registered_count })}
        confirmLabel={t.manage.confirmYes}
        cancelLabel={t.manage.confirmNo}
        busy={cancel.busy}
        onConfirm={() => void onConfirm()}
        onCancel={() => setOpen(false)}
      />
    </ManageSection>
  )
}

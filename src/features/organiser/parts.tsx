import { forwardRef, useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CircleAlert } from 'lucide-react'
import type { Tables } from '../../shared/db.types'
import type { EventStatus } from '../../domain/eventForm'
import { statusBadgeKind, type ActionErrorKey } from '../../domain/organiser'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { Badge, Banner, Button } from '../../shared/ui'
import { strings } from './strings'

export function StatusBadge({ status }: { status: EventStatus }) {
  const c = useStrings(common)
  return <Badge kind={statusBadgeKind(status)}>{c.eventStatus[status]}</Badge>
}

/** A page section with an id, so the in-page navigation can link to it. */
export function ManageSection({ id, title, help, children }: { id: string; title: string; help?: string; children: ReactNode }) {
  return (
    <section className="section org-section" id={id} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      {help && <p className="text-muted">{help}</p>}
      {children}
    </section>
  )
}

/** A failed write, in the user's language. */
export function ActionError({ error }: { error: ActionErrorKey | null }) {
  const t = useStrings(strings)
  return error ? <Banner tone="error">{t.errors[error]}</Banner> : null
}

/** Lists every form error at the top; each link moves focus to its field (WCAG error summary pattern). */
export const ErrorSummary = forwardRef<HTMLDivElement, { title: string; items: { id: string; text: string }[] }>(
  function ErrorSummary({ title, items }, ref) {
    const focusField = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
      e.preventDefault()
      document.getElementById(id)?.focus()
    }
    return (
      <div className="org-error-summary" role="alert" tabIndex={-1} ref={ref}>
        <h2>
          <CircleAlert aria-hidden size={22} /> {title}
        </h2>
        <ul>
          {items.map((i) => (
            <li key={i.id}>
              <a href={`#${i.id}`} onClick={(e) => focusField(e, i.id)}>
                {i.text}
              </a>
            </li>
          ))}
        </ul>
      </div>
    )
  },
)

/** A labelled group of checkboxes (fieldset + legend) with optional help and error text. */
export function CheckboxGroup({ legend, help, error, children }: { legend: string; help?: string; error?: string; children: ReactNode }) {
  const id = useId()
  return (
    <fieldset
      className={error ? 'org-group field--invalid' : 'org-group'}
      aria-describedby={[help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined}
    >
      <legend className="field__label">{legend}</legend>
      {help && (
        <p className="field__help" id={`${id}-help`}>
          {help}
        </p>
      )}
      {error && (
        <p className="field__error" id={`${id}-error`}>
          <CircleAlert aria-hidden size={18} />
          {error}
        </p>
      )}
      <div className="org-group__options">{children}</div>
    </fieldset>
  )
}

/** Native modal confirmation: the browser keeps focus inside and returns it to the opener on close. */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  body: string
  confirmLabel: string
  cancelLabel: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const d = ref.current
    if (open && d && !d.open) d.showModal()
    if (!open && d?.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      className="org-dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
    >
      <h2 id={titleId}>{title}</h2>
      <p>{body}</p>
      <div className="btn-row">
        <Button variant="danger" onClick={onConfirm} disabled={busy}>
          {confirmLabel}
        </Button>
        <Button onClick={onCancel}>{cancelLabel}</Button>
      </div>
    </dialog>
  )
}

/** Status of an existing organiser application (pending or rejected; approved organisers see the console). */
export function ApplicationStatus({ organiser }: { organiser: Tables<'organisers'> }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const rejected = organiser.status === 'rejected'
  return (
    <div className="stack">
      <Banner tone={rejected ? 'warning' : 'info'} title={rejected ? t.home.rejectedTitle : t.home.pendingTitle}>
        <p>{rejected ? t.home.rejectedBody : t.home.pendingBody}</p>
        {organiser.review_note && <p>{fmt(t.home.reviewNote, { note: organiser.review_note })}</p>}
        {rejected && (
          <p>
            <Link to="/contact">{t.home.contactLink}</Link>
          </p>
        )}
      </Banner>
      <div className="card card--accent">
        <h2>{t.apply.statusTitle}</h2>
        <dl className="org-facts">
          <dt>{t.apply.name}</dt>
          <dd>{organiser.name}</dd>
          <dt>{t.apply.kind}</dt>
          <dd>{c.organiserKind[organiser.kind]}</dd>
          <dt>{t.home.colStatus}</dt>
          <dd>
            <Badge kind={rejected ? 'neutral' : 'pending'}>{c.approval[organiser.status]}</Badge>
          </dd>
        </dl>
      </div>
    </div>
  )
}

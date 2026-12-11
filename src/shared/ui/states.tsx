import type { ReactNode } from 'react'
import { useStrings } from '../i18n'
import { common } from '../strings'
import { Button } from './Button'

/** Nothing to show: say why and what to do next. */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <p>
        <strong>{title}</strong>
      </p>
      {children}
      {action && <div className="btn-row">{action}</div>}
    </div>
  )
}

/** Plain text loading message, announced politely. No spinner (motion rule). */
export function Loading({ label }: { label?: string }) {
  const t = useStrings(common)
  return (
    <p className="loading" role="status">
      {label ?? `${t.status.loading}…`}
    </p>
  )
}

/** Load failure with an optional retry. */
export function ErrorState({ title, message, onRetry }: { title?: string; message?: string; onRetry?: () => void }) {
  const t = useStrings(common)
  return (
    <div className="error-state" role="alert">
      <p>
        <strong>{title ?? t.errors.genericTitle}</strong>
      </p>
      <p>{message ?? t.errors.genericBody}</p>
      {onRetry && (
        <div className="btn-row">
          <Button onClick={onRetry}>{t.actions.retry}</Button>
        </div>
      )}
    </div>
  )
}

/** Text first ("4 of 12 tasks done"), then a thin bar. The bar is decorative; the text carries the meaning. */
export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  return (
    <div className="progress">
      <p className="progress__label">{label}</p>
      <div className="progress__track" aria-hidden>
        <div className="progress__bar" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

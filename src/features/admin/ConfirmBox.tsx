import { useId } from 'react'
import { Button } from '../../shared/ui'

/** Inline confirmation for a consequential action (no pop-up). Focus moves to the confirm button. */
export function ConfirmBox({
  text,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  busy,
}: {
  text: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
  busy?: boolean
}) {
  const id = useId()
  return (
    <div className="confirm-box" role="group" aria-labelledby={id}>
      <p id={id}>{text}</p>
      <div className="btn-row">
        <Button variant="danger" onClick={onConfirm} disabled={busy} autoFocus>
          {confirmLabel}
        </Button>
        <Button onClick={onCancel}>{cancelLabel}</Button>
      </div>
    </div>
  )
}

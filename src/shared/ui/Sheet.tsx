import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useStrings } from '../i18n'
import { common } from '../strings'
import { Button } from './Button'

/**
 * Side sheet for mobile filters. A native modal <dialog>: showModal() makes the page behind inert,
 * so focus stays inside; the browser returns focus to the opener on close. Escape and "Close" call onClose.
 */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const t = useStrings(common)
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key !== 'Escape') return
    e.preventDefault() // keep the dialog in sync with `open`; the parent closes it
    onClose()
  }

  return (
    <dialog ref={ref} className="sheet" aria-labelledby={titleId} onKeyDown={onKeyDown} onCancel={(e) => e.preventDefault()}>
      <div className="sheet__header">
        <h2 id={titleId}>{title}</h2>
        <Button onClick={onClose}>
          <X aria-hidden size={20} />
          {t.actions.close}
        </Button>
      </div>
      <div className="sheet__body">{children}</div>
    </dialog>
  )
}

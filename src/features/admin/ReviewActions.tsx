import { useState } from 'react'
import { useStrings } from '../../shared/i18n'
import { Button, TextArea } from '../../shared/ui'
import { strings } from './strings'

/** Optional note to the submitter, then Approve (primary) or Reject (danger). */
export function ReviewActions({ busy, onReview }: { busy: boolean; onReview: (approve: boolean, note: string) => void }) {
  const t = useStrings(strings)
  const [note, setNote] = useState('')
  return (
    <div className="review-actions">
      <TextArea label={t.note} help={t.noteHelp} value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} />
      <div className="btn-row">
        <Button variant="primary" disabled={busy} onClick={() => onReview(true, note.trim())}>
          {t.approve}
        </Button>
        <Button variant="danger" disabled={busy} onClick={() => onReview(false, note.trim())}>
          {t.reject}
        </Button>
      </div>
    </div>
  )
}

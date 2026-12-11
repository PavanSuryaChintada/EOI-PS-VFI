import { useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { confirmWordMatches, exportFileName, serialiseExport } from '../../domain/account'
import { fmt, useStrings } from '../../shared/i18n'
import { supabase } from '../../shared/supabase'
import { Banner, Button, TextField } from '../../shared/ui'
import { useOnboarding } from '../../state/onboarding'
import { useSession } from '../../state/session'
import { ACCOUNT_DELETED } from './AccountDeletedNotice'
import { strings } from './strings'

function downloadText(text: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.append(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** Export (download JSON) and delete the account (GDPR, TC-16). */
export function DataSection() {
  const t = useStrings(strings)
  const signOut = useSession((s) => s.signOut)
  const navigate = useNavigate()
  const [exportState, setExportState] = useState<'busy' | 'downloaded' | 'exportFailed' | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [typed, setTyped] = useState('')
  const [wordError, setWordError] = useState(false)
  const [deleteState, setDeleteState] = useState<'busy' | 'failed' | null>(null)
  const openRowRef = useRef<HTMLDivElement>(null)
  const wordRef = useRef<HTMLInputElement>(null)
  const word = t.data.confirmWord

  async function download() {
    setExportState('busy')
    const { data, error } = await supabase.rpc('export_my_data')
    if (error) return setExportState('exportFailed')
    downloadText(serialiseExport(data), exportFileName())
    setExportState('downloaded')
  }

  function cancel() {
    setConfirming(false)
    setTyped('')
    setWordError(false)
    setDeleteState(null)
    // The open button is back in the DOM after this render.
    setTimeout(() => openRowRef.current?.querySelector('button')?.focus(), 0)
  }

  async function onDelete(e: FormEvent) {
    e.preventDefault()
    if (!confirmWordMatches(typed, word)) {
      setWordError(true)
      return wordRef.current?.focus()
    }
    setDeleteState('busy')
    const { error } = await supabase.rpc('delete_my_account')
    if (error) return setDeleteState('failed')
    useOnboarding.getState().clear()
    await signOut()
    navigate('/', { replace: true, state: { [ACCOUNT_DELETED]: true } })
  }

  return (
    <>
      <div className="account-block">
        <h3>{t.data.exportTitle}</h3>
        <p>{t.data.exportBody}</p>
        <div className="btn-row">
          <Button onClick={() => void download()} disabled={exportState === 'busy'}>
            {exportState === 'busy' ? t.data.downloading : t.data.download}
          </Button>
        </div>
        {exportState === 'downloaded' && <Banner tone="success">{t.data.downloaded}</Banner>}
        {exportState === 'exportFailed' && <Banner tone="error">{t.data.exportFailed}</Banner>}
      </div>

      <div className="account-danger">
        <h3>{t.data.deleteTitle}</h3>
        <p>{t.data.deleteBody}</p>
        <ul>
          {t.data.deletedList.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="text-muted">{t.data.keptNote}</p>
        {!confirming ? (
          <div className="btn-row" ref={openRowRef}>
            <Button variant="danger" onClick={() => setConfirming(true)}>
              {t.data.delete}
            </Button>
          </div>
        ) : (
          <form className="stack" onSubmit={onDelete} noValidate>
            <TextField
              ref={wordRef}
              label={fmt(t.data.confirmLabel, { word })}
              help={t.data.confirmHelp}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              error={wordError ? fmt(t.data.confirmWrong, { word }) : undefined}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              // Opened by the user's click on "Delete my account"; focus moves to the field that is now required.
              autoFocus
            />
            {deleteState === 'failed' && <Banner tone="error">{t.data.deleteFailed}</Banner>}
            <div className="btn-row">
              <Button type="submit" variant="danger" className="account-danger__confirm" disabled={deleteState === 'busy'}>
                {deleteState === 'busy' ? t.data.deleting : t.data.confirmDelete}
              </Button>
              <Button variant="text" onClick={cancel}>
                {t.data.cancel}
              </Button>
            </div>
          </form>
        )}
      </div>
    </>
  )
}

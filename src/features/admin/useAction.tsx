import { useCallback, useState } from 'react'
import { useStrings } from '../../shared/i18n'
import { Banner } from '../../shared/ui'
import { strings } from './strings'

type Result = { tone: 'success' | 'error'; text: string; n: number }
type Call = () => PromiseLike<{ error: { message: string } | null }>

/**
 * Runs one admin mutation (RPC or table write) and keeps the outcome as a Banner.
 * Database errors arrive as snake_case codes (forbidden, not_pending, …) and are shown translated.
 */
export function useAction() {
  const t = useStrings(strings)
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)

  const show = useCallback((tone: Result['tone'], text: string) => setResult((r) => ({ tone, text, n: (r?.n ?? 0) + 1 })), [])

  /** Returns the error code ('' on success) so callers can map form-specific errors. */
  const run = useCallback(
    async (call: Call, success: string): Promise<string> => {
      setBusy(true)
      const { error } = await call()
      setBusy(false)
      const code = error?.message ?? ''
      const known = code in t.rpcErrors ? t.rpcErrors[code as keyof typeof t.rpcErrors] : t.rpcErrors.generic
      show(error ? 'error' : 'success', error ? known : success)
      return code
    },
    [t, show],
  )

  const banner = result && (
    // Keyed so each new outcome remounts and scrolls into view next to where the admin is working.
    <div key={result.n} ref={(el) => el?.scrollIntoView?.({ block: 'nearest' })}>
      <Banner tone={result.tone}>{result.text}</Banner>
    </div>
  )
  return { run, show, busy, banner }
}

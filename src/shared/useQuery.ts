import { useCallback, useEffect, useState, type DependencyList } from 'react'

export type QueryState<T> = {
  /** Last loaded data. Kept while a reload runs, so the screen does not flicker after a mutation. */
  data: T | undefined
  error: Error | null
  loading: boolean
  reload: () => void
}

type Settled<T> = { key: DependencyList; data: T | undefined; error: Error | null }

const sameKey = (a: DependencyList, b: DependencyList) => a.length === b.length && a.every((v, i) => Object.is(v, b[i]))

/**
 * Runs `fn` on mount and whenever `deps` change.
 * Caching approach (R-13): no client cache. Each screen fetches on mount and calls `reload()` after a mutation.
 */
export function useQuery<T>(fn: () => Promise<T>, deps: DependencyList): QueryState<T> {
  const [tick, setTick] = useState(0)
  const [settled, setSettled] = useState<Settled<T> | null>(null)
  const key = [...deps, tick]

  useEffect(() => {
    let active = true
    fn().then(
      (data) => active && setSettled({ key, data, error: null }),
      (err: unknown) =>
        active && setSettled({ key, data: undefined, error: err instanceof Error ? err : new Error(String(err)) }),
    )
    return () => {
      active = false
    }
    // fn and key are rebuilt every render; `key` (deps + reload tick) is the real dependency list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, key)

  const reload = useCallback(() => setTick((t) => t + 1), [])
  const loading = !settled || !sameKey(settled.key, key)
  return { data: settled?.data, error: loading ? null : (settled?.error ?? null), loading, reload }
}

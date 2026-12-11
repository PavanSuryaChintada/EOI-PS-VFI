/** Stand-in for a Supabase query builder in tests: every method returns itself; awaiting it gives `result`. */
export function query(result: { data: unknown; error?: { message: string } | null; count?: number }) {
  const settled = { error: null, ...result }
  const proxy: object = new Proxy(
    {},
    { get: (_target, key) => (key === 'then' ? (resolve: (v: unknown) => void) => resolve(settled) : () => proxy) },
  )
  return proxy
}


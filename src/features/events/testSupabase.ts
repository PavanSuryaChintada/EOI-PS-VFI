// Test double for src/shared/supabase, used with:
//   vi.mock('../../shared/supabase', async () => (await import('../events/testSupabase')).mockModule)
// Every query chain resolves to the result configured for its table ("table.insert" etc. for writes).
import { vi } from 'vitest'

type Result = { data: unknown; error: { message: string; code?: string } | null }
export type Call = { target: string; method: string; args: unknown[] }

export const fake = {
  results: {} as Record<string, Result>,
  rpc: {} as Record<string, Result>,
  calls: [] as Call[],
  reset() {
    this.results = {}
    this.rpc = {}
    this.calls = []
  },
  /** Calls made on one table (or 'rpc'), e.g. fake.on('events'). */
  on(target: string) {
    return this.calls.filter((c) => c.target === target)
  },
}

const WRITES = ['insert', 'update', 'delete'] as const

function chain(table: string): object {
  let write: string | undefined
  const proxy: object = new Proxy(
    {},
    {
      get(_, prop: string) {
        if (prop === 'then') {
          const result = (write && fake.results[`${table}.${write}`]) || fake.results[table] || { data: [], error: null }
          return (resolve: (r: Result) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(result).then(resolve, reject)
        }
        return (...args: unknown[]) => {
          if ((WRITES as readonly string[]).includes(prop)) write = prop
          fake.calls.push({ target: table, method: prop, args })
          return proxy
        }
      },
    },
  )
  return proxy
}

export const mockModule = {
  supabase: {
    from: vi.fn((table: string) => chain(table)),
    rpc: vi.fn(async (fn: string, args?: unknown) => {
      fake.calls.push({ target: 'rpc', method: fn, args: [args] })
      return fake.rpc[fn] ?? { data: null, error: null }
    }),
  },
  unwrap<T>(res: { data: T; error: { message: string } | null }): T {
    if (res.error) throw new Error(res.error.message)
    return res.data
  },
}

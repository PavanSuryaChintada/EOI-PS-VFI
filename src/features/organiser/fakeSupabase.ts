// Test helper: a chainable stand-in for the Supabase client that records writes and RPC calls.
import { vi } from 'vitest'

type Res = { data: unknown; error: { message: string; code?: string } | null }
export type Call = { table: string; op: 'select' | 'insert' | 'update' | 'delete'; payload?: unknown; filters: unknown[] }

/** `responses` is keyed by "table.op" (e.g. "events.insert") or "rpc.name"; missing keys answer { data: null }. */
export function fakeSupabase(responses: Record<string, Res>) {
  const calls: Call[] = []
  const rpcCalls: { name: string; args: unknown }[] = []
  const answer = (key: string): Res => responses[key] ?? { data: null, error: null }

  const from = vi.fn((table: string) => {
    const call: Call = { table, op: 'select', filters: [] }
    calls.push(call)
    const builder = {
      select: () => builder,
      insert: (payload: unknown) => ((call.op = 'insert'), (call.payload = payload), builder),
      update: (payload: unknown) => ((call.op = 'update'), (call.payload = payload), builder),
      delete: () => ((call.op = 'delete'), builder),
      eq: (...f: unknown[]) => (call.filters.push(f), builder),
      order: () => builder,
      single: () => builder,
      maybeSingle: () => builder,
      then: (resolve: (r: Res) => unknown) => Promise.resolve(answer(`${table}.${call.op}`)).then(resolve),
    }
    return builder
  })
  const rpc = vi.fn((name: string, args?: unknown) => {
    rpcCalls.push({ name, args })
    return Promise.resolve(answer(`rpc.${name}`))
  })
  return { client: { from, rpc }, calls, rpcCalls }
}

/** Same contract as shared/supabase unwrap (the real module needs env vars). */
export function unwrap<T>(res: { data: T; error: null } | { data: null; error: { message: string } }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

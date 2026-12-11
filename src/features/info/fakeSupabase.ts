// Test helper: a chainable stand-in for the Supabase client. Use in a test file with
// vi.mock('../../shared/supabase', async () => (await import('../info/fakeSupabase')).module)

export type Reply = { data: unknown; error: { message: string } | null }
export type Call = { target: string; ops: string[]; args: unknown[][] }

export const ok = (data: unknown): Reply => ({ data, error: null })

export const fake = {
  calls: [] as Call[],
  /** Answers every query by table or function name and the builder methods used (e.g. 'insert', 'maybeSingle'). */
  reply: (() => ok([])) as (target: string, ops: string[]) => Reply,
  reset(reply: (target: string, ops: string[]) => Reply) {
    fake.calls = []
    fake.reply = reply
  },
}

function builder(target: string, firstArgs: unknown[] = []) {
  const call: Call = { target, ops: [], args: [firstArgs] }
  fake.calls.push(call)
  const proxy: object = new Proxy(
    {},
    {
      get(_, prop) {
        if (prop === 'then') {
          return (resolve: (r: Reply) => unknown, reject: (e: unknown) => unknown) =>
            Promise.resolve(fake.reply(target, call.ops)).then(resolve, reject)
        }
        return (...args: unknown[]) => {
          call.ops.push(String(prop))
          call.args.push(args)
          return proxy
        }
      },
    },
  )
  return proxy
}

export const module = {
  supabase: { from: (table: string) => builder(table), rpc: (fn: string, args: unknown) => builder(fn, [args]) },
  unwrap<T>(res: { data: T; error: { message: string } | null }): T {
    if (res.error) throw new Error(res.error.message)
    return res.data
  },
}

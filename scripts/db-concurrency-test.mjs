// TC-07 under real concurrency: N users on N separate connections race for the only seat of a capacity-1 event.
// The race needs separate committed transactions, so fixtures are committed, named zz-test-*, and always
// deleted in `finally` (also at the start, in case an earlier run was interrupted). Called by scripts/db-test.mjs.
import pg from 'pg'

const CLEANUP = `
  delete from public.organisers where name like 'zz-test-%';            -- cascades events, registrations, notifications
  delete from auth.users where email like 'zz-test-%@zz-test.invalid';  -- cascades profiles`

export async function runConcurrencyTest(connectionString, racers = 5) {
  const lines = ['1..5']
  const check = (ok, desc) => lines.push(`${ok ? 'ok' : 'not ok'} ${lines.length} - ${desc}`)
  const owner = new pg.Client({ connectionString })
  await owner.connect()
  try {
    await owner.query(CLEANUP)
    const { rows: users } = await owner.query(
      `insert into auth.users (id, email, aud, role, instance_id)
       select gen_random_uuid(), 'zz-test-race-' || i || '@zz-test.invalid', 'authenticated', 'authenticated',
              '00000000-0000-0000-0000-000000000000'
       from generate_series(0, $1) i returning id`, [racers])
    const [organiserOwner, ...people] = users.map((u) => u.id)
    const { rows: [{ id: eventId }] } = await owner.query(
      `with o as (insert into public.organisers (owner_id, name, kind, status)
                  values ($1, 'zz-test-race organiser', 'community', 'approved') returning id)
       insert into public.events (organiser_id, title, summary, category, format, starts_at, ends_at, capacity, status)
       select o.id, 'zz-test race', 'Concurrency test', 'welcome', 'online',
              now() + interval '7 days', now() + interval '7 days 2 hours', 1, 'approved'
       from o returning id`, [organiserOwner])

    // query_timeout: a stalled pooler connection fails the test instead of hanging the suite (cleanup still runs).
    const clients = people.map(() => new pg.Client({ connectionString, query_timeout: 60_000 }))
    let outcomes
    try {
      await Promise.all(clients.map((c) => c.connect()))
      // Impersonate on every connection first (one simple-protocol round trip each; the ids are uuids from the
      // database, safe to inline), then fire all registrations at once so they contend for the event row lock.
      await Promise.all(clients.map((c, i) => c.query(`begin; set local role authenticated;
        select set_config('request.jwt.claims', '{"sub": "${people[i]}", "role": "authenticated"}', true)`)))
      outcomes = await Promise.all(clients.map(async (c) => {
        try {
          await c.query(`select public.register_for_event('${eventId}')`)
          await c.query('commit')
          return 'registered'
        } catch (e) {
          await c.query('rollback')
          return e.message
        }
      }))
    } finally {
      await Promise.all(clients.map((c) => c.end().catch(() => {})))
    }

    const count = (x) => outcomes.filter((o) => o === x).length
    check(outcomes.length === racers, `TC-07 race: ${racers} concurrent register_for_event calls on ${racers} connections`)
    check(count('registered') === 1, `TC-07 race: exactly one succeeds (outcomes: ${outcomes.join(', ')})`)
    check(count('event_full') === racers - 1, `TC-07 race: the other ${racers - 1} get event_full`)
    const { rows: [ev] } = await owner.query(
      `select e.registered_count,
              (select count(*)::int from public.event_registrations r where r.event_id = e.id and r.status = 'registered') as actual
       from public.events e where e.id = $1`, [eventId])
    check(ev.registered_count === 1, `TC-07 race: registered_count = 1 (got ${ev.registered_count})`)
    check(ev.actual === 1, `TC-07 race: exactly one registration row (got ${ev.actual})`)
  } finally {
    await owner.query(CLEANUP)
    await owner.end()
  }
  return lines
}

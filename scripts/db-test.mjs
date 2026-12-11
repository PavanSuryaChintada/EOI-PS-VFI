// Database test runner (pgTAP). Each supabase/tests/*.sql file runs in its own transaction on SUPABASE_DB_URL,
// after supabase/tests/helpers/setup.sql, and is always rolled back. pgTAP is created inside that transaction,
// so the hosted schema is never changed. Then the committed-fixture concurrency test runs (TC-07).
//   npm run db:test                 all files + concurrency
//   npm run db:test -- 040          only files whose name contains "040" (no concurrency test)
//   npm run db:test -- concurrency  only the concurrency test
//   npm run db:test -- --report     also write docs/reports/db-tests.md
import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'
import { runConcurrencyTest } from './db-concurrency-test.mjs'

const root = path.resolve(import.meta.dirname, '..')
const env = Object.fromEntries(
  fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
)
if (!env.SUPABASE_DB_URL) throw new Error('Missing SUPABASE_DB_URL in .env')

const args = process.argv.slice(2)
const filters = args.filter((a) => !a.startsWith('--'))
const testsDir = path.join(root, 'supabase/tests')
const setupSql = fs.readFileSync(path.join(testsDir, 'helpers/setup.sql'), 'utf8')
const files = fs.readdirSync(testsDir)
  .filter((f) => f.endsWith('.sql') && (!filters.length || filters.some((x) => f.includes(x))))
  .sort()

const TAP_LINE = /^(not ok|ok|1\.\.|#)/

async function runFile(file) {
  const sql = fs.readFileSync(path.join(testsDir, file), 'utf8')
  const db = new pg.Client({ connectionString: env.SUPABASE_DB_URL })
  const lines = []
  let error = null
  await db.connect()
  try {
    await db.query('begin')
    await db.query('create extension if not exists pgtap with schema extensions')
    await db.query(setupSql)
    for (const result of [].concat(await db.query(sql))) {
      for (const row of result.rows ?? []) {
        for (const v of Object.values(row)) {
          if (typeof v === 'string') lines.push(...v.split('\n').filter((l) => TAP_LINE.test(l)))
        }
      }
    }
  } catch (e) {
    const line = e.position ? ` (line ${sql.slice(0, Number(e.position)).split('\n').length})` : ''
    error = `${e.message}${line}`
  } finally {
    await db.query('rollback').catch(() => {})
    await db.end()
  }
  return summarise(file, lines, error)
}

async function runConcurrency() {
  try {
    return summarise('concurrency (scripts/db-concurrency-test.mjs)', await runConcurrencyTest(env.SUPABASE_DB_URL), null)
  } catch (e) {
    return summarise('concurrency (scripts/db-concurrency-test.mjs)', [], e.message)
  }
}

function summarise(name, lines, error) {
  const plan = Number(lines.find((l) => l.startsWith('1..'))?.slice(3))
  const results = lines.filter((l) => /^(not )?ok \d/.test(l))
  const failed = results.filter((l) => l.startsWith('not ok'))
  const skipped = results.filter((l) => /# SKIP/i.test(l))
  if (!error && results.length !== plan) error = `planned ${plan} tests but ran ${results.length}`
  return { name, lines, results, failed, skipped, passed: results.length - failed.length - skipped.length, error }
}

const reports = []
for (const f of files) reports.push(await runFile(f))
if (!filters.length || filters.includes('concurrency')) reports.push(await runConcurrency())

let anyFailed = false
for (const r of reports) {
  const ok = !r.error && r.failed.length === 0
  anyFailed ||= !ok
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${r.name}  ${r.passed} passed, ${r.failed.length} failed, ${r.skipped.length} skipped`)
  for (const l of r.skipped) console.log(`      ${l}`)
  if (!ok) {
    for (const l of r.lines.filter((x) => !x.startsWith('ok '))) console.log(`      ${l}`)
    if (r.error) console.log(`      ERROR: ${r.error}`)
  }
}
const total = (k) => reports.reduce((n, r) => n + (typeof r[k] === 'number' ? r[k] : r[k].length), 0)
console.log(`\nTotal: ${total('passed')} passed, ${total('failed')} failed, ${total('skipped')} skipped, ` +
  `${reports.filter((r) => r.error).length} file errors, ${reports.length} files`)

if (args.includes('--report')) writeReport()
process.exit(anyFailed ? 1 : 0)

// docs/reports/db-tests.md: totals, per-file results and the RLS matrix exactly as verified by 010_rls_matrix.sql.
function writeReport() {
  const actors = ['anon', 'user_own', 'user_other', 'organiser', 'admin', 'super_admin']
  const cells = new Map()
  for (const r of reports) {
    for (const l of r.results) {
      const m = l.match(/^(not )?ok \d+ - rls \| (\w+) \| (\w+) \| (\w+) \| (allow|deny)/)
      if (m) cells.set(`${m[2]}|${m[4]}|${m[3]}`, m[1] ? `**FAIL** (expected ${m[5]})` : m[5])
    }
  }
  const ops = ['select', 'insert', 'update', 'delete']
  const rows = [...new Set([...cells.keys()].map((k) => k.split('|').slice(0, 2).join('|')))].sort((a, b) => {
    const [ta, oa] = a.split('|')
    const [tb, ob] = b.split('|')
    return ta.localeCompare(tb) || ops.indexOf(oa) - ops.indexOf(ob)
  })
  const md = [
    '# Database test report',
    '',
    `- Date: ${new Date().toISOString().slice(0, 10)}`,
    '- Command: `npm run db:test -- --report` (plain run: `npm run db:test`)',
    '- Target: hosted Supabase database (`SUPABASE_DB_URL`). Every test file runs in one transaction that is rolled back;',
    '  pgTAP is created inside that transaction. The concurrency test commits `zz-test-*` fixtures and deletes them in a `finally` block.',
    `- Totals: **${total('passed')} passed, ${total('failed')} failed, ${total('skipped')} skipped**, ` +
      `${reports.filter((r) => r.error).length} file errors, ${reports.length} files.`,
    '',
    '## Per file',
    '',
    '| File | Result | Passed | Failed | Skipped |',
    '|---|---|---|---|---|',
    ...reports.map((r) => `| ${r.name} | ${!r.error && !r.failed.length ? 'pass' : 'FAIL'} | ${r.passed} | ${r.failed.length} | ${r.skipped.length} |`),
    '',
    ...(reports.some((r) => r.failed.length || r.error)
      ? ['## Failures', '', ...reports.flatMap((r) => [...r.failed.map((l) => `- ${r.name}: ${l}`), ...(r.error ? [`- ${r.name}: ERROR ${r.error}`] : [])]), '']
      : []),
    '## RLS matrix (as verified)',
    '',
    'Actors: `anon` = no session (also the guest); `user_own` = the user who owns the row; `user_other` = another signed-in user;',
    '`organiser` = owner of the approved organisation that runs the event (a plain organiser for non-event tables);',
    '`admin`; `super_admin`. "allow" = the statement succeeds and touches the target row; "deny" = permission error,',
    'RLS violation, or zero rows visible/affected. Each cell is one pgTAP assertion in `supabase/tests/010_rls_matrix.sql`.',
    '',
    `| Table | Operation | ${actors.join(' | ')} |`,
    `|---|---|${actors.map(() => '---').join('|')}|`,
    ...rows.map((row) => {
      const [table, op] = row.split('|')
      return `| ${table} | ${op} | ${actors.map((a) => cells.get(`${table}|${op}|${a}`) ?? 'n/a').join(' | ')} |`
    }),
    '',
  ].join('\n')
  fs.mkdirSync(path.join(root, 'docs/reports'), { recursive: true })
  fs.writeFileSync(path.join(root, 'docs/reports/db-tests.md'), md)
  console.log('Wrote docs/reports/db-tests.md')
}

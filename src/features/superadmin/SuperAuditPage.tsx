import { useState } from 'react'
import { auditChanges, labelOf, type Change } from '../../domain/admin'
import type { Json } from '../../shared/db.types'
import { formatDateTime } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Button, DataTable, EmptyState, ErrorState, Loading, SelectField } from '../../shared/ui'
import { useUi } from '../../state/ui'
import { strings } from './strings'
import { SuperTop } from './SuperTop'

const PAGE = 50
const ACTIONS = ['insert', 'update', 'delete'] as const
const SHOWN = 4

async function loadAudit(table: string, action: string, page: number) {
  let q = supabase
    .from('audit_log')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * PAGE, page * PAGE + PAGE - 1)
  if (table) q = q.eq('target_table', table)
  if (action) q = q.eq('action', action)
  const res = await q
  if (res.error) throw new Error(res.error.message)
  return { rows: res.data, total: res.count ?? 0 }
}

/** "field: from → to" rows; inserts show the new value, deletes the old one. Long lists collapse. */
function ChangeList({ details, action }: { details: Json; action: string }) {
  const t = useStrings(strings)
  const changes = auditChanges(details)
  const item = (ch: Change) => (
    <li key={ch.field}>
      <b>{ch.field}</b>:{' '}
      {action === 'insert' ? ch.to : action === 'delete' ? ch.from : `${ch.from ?? t.empty} → ${ch.to ?? t.empty}`}
    </li>
  )
  if (changes.length === 0) return null
  return (
    <ul className="change-list">
      {changes.slice(0, SHOWN).map(item)}
      {changes.length > SHOWN && (
        <li>
          <details>
            <summary>{fmt(t.moreChanges, { count: changes.length - SHOWN })}</summary>
            <ul className="change-list">{changes.slice(SHOWN).map(item)}</ul>
          </details>
        </li>
      )}
    </ul>
  )
}

/** FR-14: the audit log, newest first, 50 per page, filtered by area and action. Actors named via list_users(). */
export default function SuperAuditPage() {
  const t = useStrings(strings)
  const lang = useUi((s) => s.lang)
  const [table, setTable] = useState('')
  const [action, setAction] = useState('')
  const [page, setPage] = useState(0)
  const { data, error, loading, reload } = useQuery(() => loadAudit(table, action, page), [table, action, page])
  const people = useQuery(async () => unwrap(await supabase.rpc('list_users', {})), [])

  const actor = (id: string | null) => {
    if (!id) return t.system
    const u = people.data?.find((p) => p.id === id)
    return u ? (u.display_name ? `${u.display_name} (${u.email})` : u.email) : t.unknownActor
  }
  const filter = (set: (v: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value)
    setPage(0)
  }
  const first = page * PAGE + 1

  return (
    <>
      <SuperTop title={t.auditTitle} lede={t.auditLede} />
      <div className="console-stack">
        <div className="filter-row">
          <SelectField
            label={t.filterTable}
            value={table}
            onChange={filter(setTable)}
            options={[{ value: '', label: t.all }, ...Object.entries(t.tables).map(([value, label]) => ({ value, label }))]}
          />
          <SelectField
            label={t.filterAction}
            value={action}
            onChange={filter(setAction)}
            options={[{ value: '', label: t.all }, ...ACTIONS.map((a) => ({ value: a, label: t.actions[a] }))]}
          />
        </div>
        {loading && !data && <Loading />}
        {error && <ErrorState onRetry={reload} />}
        {data &&
          (data.rows.length === 0 ? (
            <EmptyState title={t.auditEmpty} />
          ) : (
            <>
              <DataTable
                caption={fmt(t.auditCaption, { from: first, to: first + data.rows.length - 1, total: data.total })}
                rows={data.rows}
                rowKey={(r) => String(r.id)}
                columns={[
                  { header: t.col.time, rowHeader: true, cell: (r) => <span className="cell-nowrap">{formatDateTime(r.created_at, lang)}</span> },
                  { header: t.col.actor, cell: (r) => actor(r.actor_id) },
                  { header: t.col.action, cell: (r) => labelOf(t.actions, r.action) },
                  { header: t.col.table, cell: (r) => labelOf(t.tables, r.target_table) },
                  { header: t.col.target, cell: (r) => <span className="code-id">{r.target_id ?? '—'}</span> },
                  { header: t.col.changes, cell: (r) => <ChangeList details={r.details} action={r.action} /> },
                ]}
              />
              <div className="pager">
                <Button disabled={page === 0 || loading} onClick={() => setPage((p) => p - 1)}>
                  {t.prev}
                </Button>
                <Button disabled={first + data.rows.length - 1 >= data.total || loading} onClick={() => setPage((p) => p + 1)}>
                  {t.next}
                </Button>
              </div>
            </>
          ))}
      </div>
    </>
  )
}

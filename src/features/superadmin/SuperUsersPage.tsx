import { useState, type FormEvent } from 'react'
import { formatNumber, keyCounts, labelOf, listAt, numAt, recordAt, shortDay } from '../../domain/admin'
import { BarList, ColumnChart } from '../../shared/charts'
import type { Enums } from '../../shared/db.types'
import { formatDate, formatDateTime } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Button, Checkbox, DataTable, EmptyState, ErrorState, LinkButton, Loading, Pagination, Section, TextField } from '../../shared/ui'
import { useSession } from '../../state/session'
import { useUi } from '../../state/ui'
import { ConfirmBox } from '../admin/ConfirmBox'
import { InvitationsPanel } from '../admin/InvitationsPanel'
import { StatTiles } from '../admin/StatTiles'
import { useAction } from '../admin/useAction'
import { strings } from './strings'
import { SuperTop } from './SuperTop'

type Role = Enums<'app_role'>
const ROLES: Role[] = ['user', 'organiser', 'content_admin', 'admin', 'super_admin']

const PAGE_SIZE = 15

const loadUsers = async (search: string) => unwrap(await supabase.rpc('list_users', { p_search: search || undefined }))
type User = Awaited<ReturnType<typeof loadUsers>>[number]

/** Search, list and change roles (set_user_role) with an inline confirmation. Your own row is read-only. */
function UsersSection({ onChanged }: { onChanged: () => void }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const me = useSession((s) => s.user?.id)
  const [input, setInput] = useState('')
  const [search, setSearch] = useState('')
  const { data, error, loading, reload } = useQuery(() => loadUsers(search), [search])
  const { run, busy, banner } = useAction()
  const [picked, setPicked] = useState<Record<string, Role>>({})
  const [confirm, setConfirm] = useState<{ user: User; role: Role } | null>(null)
  const [page, setPage] = useState(1)
  const [showSynthetic, setShowSynthetic] = useState(false)
  // Synthetic demo users (D-34) are hidden unless asked for; the list is paged.
  const visible = (data ?? []).filter((u) => showSynthetic || !u.email.startsWith('zz-synth-'))
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const current = Math.min(page, totalPages)
  const pageRows = visible.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSearch(input.trim())
    setPage(1)
  }
  const change = async ({ user, role }: { user: User; role: Role }) => {
    const code = await run(() => supabase.rpc('set_user_role', { p_user: user.id, p_role: role }), fmt(t.roleChanged, { email: user.email, role: c.roles[role] }))
    setConfirm(null)
    if (!code) onChanged()
    reload()
  }

  return (
    <Section title={t.usersTitle}>
      <p>{t.usersLede}</p>
      <form className="filter-row" role="search" onSubmit={submit}>
        <TextField label={t.search} type="search" value={input} onChange={(e) => setInput(e.target.value)} />
        <Button type="submit">{t.searchButton}</Button>
      </form>
      <p className="meta-line">{t.usersLimit}</p>
      <Checkbox
        label={t.showSynthetic}
        checked={showSynthetic}
        onChange={(e) => {
          setShowSynthetic(e.target.checked)
          setPage(1)
        }}
      />
      {banner}
      {confirm && (
        <ConfirmBox
          text={fmt(t.confirmRole, { email: confirm.user.email, from: c.roles[confirm.user.role], to: c.roles[confirm.role] })}
          confirmLabel={t.confirmRoleYes}
          cancelLabel={t.keep}
          busy={busy}
          onConfirm={() => void change(confirm)}
          onCancel={() => setConfirm(null)}
        />
      )}
      {loading && !data && <Loading />}
      {error && <ErrorState onRetry={reload} />}
      {data &&
        (visible.length === 0 ? (
          <EmptyState title={t.noUsers} />
        ) : (
          <>
          <DataTable
            caption={fmt(t.usersCaption, { count: visible.length })}
            rows={pageRows}
            rowKey={(u) => u.id}
            columns={[
              { header: t.col.email, rowHeader: true, cell: (u) => u.email },
              { header: t.col.name, cell: (u) => u.display_name || t.noName },
              { header: t.col.role, cell: (u) => c.roles[u.role] },
              { header: t.col.created, cell: (u) => <span className="cell-nowrap">{formatDate(u.created_at, lang)}</span> },
              { header: t.col.lastSignIn, cell: (u) => <span className="cell-nowrap">{u.last_sign_in_at ? formatDateTime(u.last_sign_in_at, lang) : t.never}</span> },
              {
                header: t.col.change,
                cell: (u) => {
                  if (u.id === me) return <span className="meta-line">{t.ownRole}</span>
                  const role = picked[u.id] ?? u.role
                  return (
                    <div className="cell-actions">
                      <select
                        className="field__input cell-select"
                        aria-label={fmt(t.newRoleFor, { email: u.email })}
                        value={role}
                        onChange={(e) => setPicked((p) => ({ ...p, [u.id]: e.target.value as Role }))}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {c.roles[r]}
                          </option>
                        ))}
                      </select>
                      <Button disabled={busy || role === u.role} onClick={() => setConfirm({ user: u, role })} aria-label={`${t.changeRole}: ${u.email}`}>
                        {t.changeRole}
                      </Button>
                    </div>
                  )
                },
              },
            ]}
          />
          <Pagination currentPage={current} totalPages={totalPages} onPageChange={setPage} totalItems={visible.length} pageSize={PAGE_SIZE} />
          </>
        ))}
    </Section>
  )
}

/** FR-14, docs/DASHBOARDS.md "Platform governance": system_overview(14) charts, users and roles, invitations. */
export default function SuperUsersPage() {
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const { data, error, loading, reload } = useQuery(async () => unwrap(await supabase.rpc('system_overview', { p_days: 14 })), [])
  const g = t.gov
  const n = (v: number) => formatNumber(v, lang)
  const roles = keyCounts(data, 'roles')
  const inv = recordAt(data, 'invitations')
  const auditDaily = listAt(data, 'audit_daily').map((d) => ({ label: shortDay(String(d.day), lang), value: numAt(d, 'count') }))
  const statusList = (key: string, names: object) => keyCounts(data, key).map((d) => ({ label: labelOf(names, d.key), value: d.value }))
  const chart = { tableLabel: g.showTable }

  return (
    <>
      <SuperTop
        title={t.govTitle}
        lede={t.govLede}
        actions={
          <>
            <LinkButton to="/super/audit">{g.auditLink}</LinkButton>
            <LinkButton to="/super/settings">{g.settingsLink}</LinkButton>
            <LinkButton to="/admin">{g.impactLink}</LinkButton>
          </>
        }
      />
      {loading && !data && <Loading />}
      {error && <ErrorState onRetry={reload} />}
      {data !== undefined && (
        <div className="console-stack">
          <StatTiles
            noData={g.noData}
            tiles={[
              { label: g.users, note: g.usersNote, value: n(roles.reduce((s, r) => s + r.value, 0)) },
              { label: g.staff, note: g.staffNote, value: n(roles.filter((r) => r.key !== 'user').reduce((s, r) => s + r.value, 0)) },
              {
                label: g.invitations,
                note: fmt(g.invitationsNote, { accepted: numAt(inv, 'accepted'), expired: numAt(inv, 'expired'), revoked: numAt(inv, 'revoked') }),
                value: n(numAt(inv, 'open')),
              },
              { label: g.audit, note: g.auditNote, value: n(auditDaily.reduce((s, d) => s + d.value, 0)) },
            ]}
          />
          <div className="chart-grid">
            <BarList title={g.rolesChart} data={roles.map((r) => ({ label: labelOf(c.roles, r.key), value: r.value }))} valueLabel={g.accounts} labelHead={t.col.role} {...chart} />
            <ColumnChart title={g.auditDaily} data={auditDaily} valueLabel={g.changes} periodLabel={g.day} {...chart} />
            <BarList title={g.auditByArea} data={statusList('audit_by_table', t.tables)} valueLabel={g.changes} labelHead={t.col.table} {...chart} />
          </div>
          <Section title={g.statusHeading}>
            <div className="chart-grid">
              <BarList title={g.eventsChart} data={statusList('events', c.eventStatus)} valueLabel={g.items} labelHead={g.status} {...chart} />
              <BarList title={g.organisersChart} data={statusList('organisers', c.approval)} valueLabel={g.items} labelHead={g.status} {...chart} />
              <BarList title={g.reportsChart} data={statusList('reports', c.reportStatus)} valueLabel={g.items} labelHead={g.status} {...chart} />
            </div>
          </Section>
          <UsersSection onChanged={reload} />
          <InvitationsPanel roles={['organiser', 'content_admin', 'admin', 'super_admin']} />
        </div>
      )}
    </>
  )
}

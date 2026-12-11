import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { readMetrics, type MetricKey } from '../../domain/admin'
import { useStrings } from '../../shared/i18n'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Breadcrumbs, PageHeader, type Crumb } from '../../shared/ui'
import { useSession } from '../../state/session'
import { strings } from './strings'
import './admin.css'

type NavItem = { to: string; label: string; count?: number | null; plain?: boolean }

type TopProps = { title: string; lede?: ReactNode; meta?: ReactNode; actions?: ReactNode; parent?: Crumb }

/**
 * Title band (Breadcrumbs + PageHeader as top-level children, D-29) and the console's sub-navigation bar.
 * Returns a fragment so the band stays first in the page.
 */
export function ConsoleTop({ root, nav, navLabel, title, lede, meta, actions, parent }: TopProps & { root: Crumb; nav: NavItem[]; navLabel: string }) {
  return (
    <>
      <Breadcrumbs items={[root, ...(parent ? [parent] : []), { label: title }]} />
      <PageHeader title={title} lede={lede} meta={meta} actions={actions} />
      <nav className="console-nav" aria-label={navLabel}>
        <ul>
          {nav.map((item, i) => {
            const body = (
              <>
                {item.label}
                {!!item.count && <span className="console-nav__count">{item.count}</span>}
              </>
            )
            return (
              <li key={item.to}>
                {item.plain ? (
                  <Link to={item.to}>{body}</Link>
                ) : (
                  <NavLink to={item.to} end={i === 0}>
                    {body}
                  </NavLink>
                )}
              </li>
            )
          })}
        </ul>
      </nav>
    </>
  )
}

/**
 * Top of every /admin page. Administrators see every queue with its count; content admins (D-32) only
 * Dashboard and Information. `refresh` re-reads the counts whenever the page's own data reloads.
 */
export function AdminTop({ refresh, ...props }: TopProps & { refresh?: unknown }) {
  const t = useStrings(strings)
  const role = useSession((s) => s.role)
  const full = role === 'admin' || role === 'super_admin'
  const { data } = useQuery(async () => (full ? readMetrics(unwrap(await supabase.rpc('platform_metrics'))) : null), [full, refresh])
  const count = (k: MetricKey) => data?.[k] ?? null
  const nav: NavItem[] = full
    ? [
        { to: '/admin', label: t.nav.dashboard },
        { to: '/admin/events', label: t.nav.events, count: count('events_pending') },
        { to: '/admin/organisers', label: t.nav.organisers, count: count('organisers_pending') },
        { to: '/admin/info', label: t.nav.information, count: count('sources_stale') },
        { to: '/admin/reports', label: t.nav.reports, count: count('reports_open') },
        { to: '/admin/organisers#invitations', label: t.nav.invitations, plain: true },
      ]
    : [
        { to: '/admin', label: t.nav.dashboard },
        { to: '/admin/info', label: t.nav.information },
      ]
  return <ConsoleTop root={{ label: t.nav.label, to: '/admin' }} nav={nav} navLabel={t.nav.sectionNav} {...props} />
}

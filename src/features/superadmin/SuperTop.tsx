import type { ReactNode } from 'react'
import { useStrings } from '../../shared/i18n'
import { ConsoleTop } from '../admin/ConsoleTop'
import { strings } from './strings'

/** Top of every /super page: title band and the super admin sub-navigation. */
export function SuperTop(props: { title: string; lede?: ReactNode; meta?: ReactNode; actions?: ReactNode }) {
  const t = useStrings(strings)
  const nav = [
    { to: '/super', label: t.nav.users },
    { to: '/super/audit', label: t.nav.audit },
    { to: '/super/settings', label: t.nav.settings },
  ]
  return <ConsoleTop root={{ label: t.nav.label, to: '/super' }} nav={nav} navLabel={t.nav.sectionNav} {...props} />
}

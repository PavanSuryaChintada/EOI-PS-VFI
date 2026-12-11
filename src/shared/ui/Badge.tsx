import type { ReactNode } from 'react'
import { useStrings } from '../i18n'
import { common } from '../strings'

export type BadgeKind = 'official' | 'community' | 'verified' | 'pending' | 'stale' | 'neutral'

type BadgeProps =
  | { kind: Exclude<BadgeKind, 'neutral'>; children?: ReactNode }
  | { kind: 'neutral'; children: ReactNode }

/** Always shows text; colour is never the only signal. Default text comes from common strings. */
export function Badge({ kind, children }: BadgeProps) {
  const t = useStrings(common)
  return <span className={`badge badge--${kind}`}>{children ?? (kind === 'neutral' ? null : t.badges[kind])}</span>
}

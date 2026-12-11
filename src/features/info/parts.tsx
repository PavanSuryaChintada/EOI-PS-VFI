import type { ReactNode } from 'react'
import { useStrings } from '../../shared/i18n'
import { strings } from './strings'

/** Link to an official page in a new tab; screen readers hear that it opens a new tab. */
export function ExternalLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const t = useStrings(strings)
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="visually-hidden"> {t.opensNewTab}</span>
    </a>
  )
}

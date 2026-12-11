import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { TIME_ZONE } from '../format'
import type { Lang } from '../i18n'
import { useUi } from '../../state/ui'
import { topicStyle } from '../topics'

const LOCALE: Record<Lang, string> = { en: 'en-GB', sv: 'sv-SE', hi: 'hi-IN' }

/** A topic or service tile: icon, linked title (whole tile clickable), one-line description. */
export function LinkTile({
  to,
  icon,
  title,
  description,
  meta,
  areaId,
}: {
  to: string
  icon: ReactNode
  title: string
  description?: string
  meta?: ReactNode
  /** Information area id: colours the tile with that topic's colour. */
  areaId?: string
}) {
  return (
    <div className="tile" style={areaId ? topicStyle(areaId) : undefined}>
      <span className="tile__icon" aria-hidden>
        {icon}
      </span>
      <span className="tile__body">
        <Link to={to} className="tile__title">
          {title}
        </Link>
        {description && <span className="tile__desc">{description}</span>}
        {meta && <span className="tile__meta">{meta}</span>}
      </span>
    </div>
  )
}

/** Calendar-style date (day + short month) in Europe/Stockholm. The full date is given to screen readers. */
export function DateBlock({ iso }: { iso: string }) {
  const lang = useUi((s) => s.lang)
  const d = new Date(iso)
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE[lang], { timeZone: TIME_ZONE, ...o }).format(d)
  return (
    <span className="date-block" aria-hidden>
      <span className="date-block__day">{part({ day: 'numeric' })}</span>
      <span className="date-block__month">{part({ month: 'short' }).replace('.', '')}</span>
    </span>
  )
}

/** Section heading row with an optional "see all" link on the right. */
export function SectionHead({ id, title, link }: { id?: string; title: string; link?: { to: string; label: string } }) {
  return (
    <div className="section-head">
      <h2 id={id}>{title}</h2>
      {link && <Link to={link.to}>{link.label}</Link>}
    </div>
  )
}

import { useEffect, useId, type HTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { useStrings } from '../i18n'
import { common } from '../strings'
import { cx } from './cx'

/** Bordered container (8px radius, no shadow). */
export function Card({
  as: Tag = 'div',
  className,
  ...rest
}: HTMLAttributes<HTMLElement> & { as?: 'div' | 'article' | 'section' | 'li' }) {
  return <Tag className={cx('card', className)} {...rest} />
}

export type Crumb = { label: string; to?: string }

/** Trail below the home page. Home is added first; the last item is the current page. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const t = useStrings(common)
  const all: Crumb[] = [{ label: t.nav.home, to: '/' }, ...items]
  return (
    <nav className="breadcrumbs" aria-label={t.breadcrumb}>
      <ol>
        {all.map((c, i) => {
          const last = i === all.length - 1
          return (
            <li key={`${i}-${c.label}`}>
              {i > 0 && <ChevronRight aria-hidden size={16} />}
              {last || !c.to ? <span aria-current={last ? 'page' : undefined}>{c.label}</span> : <Link to={c.to}>{c.label}</Link>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** Page h1 with optional lede, meta line (e.g. "Last checked") and actions. Also sets the browser tab title. */
export function PageHeader({ title, lede, meta, actions }: { title: string; lede?: ReactNode; meta?: ReactNode; actions?: ReactNode }) {
  const t = useStrings(common)
  useEffect(() => {
    document.title = `${title} · ${t.siteName}`
  }, [title, t.siteName])
  return (
    <header className="page-header">
      <h1>{title}</h1>
      {meta && <p className="page-header__meta">{meta}</p>}
      {lede && <p className="page-header__lede">{lede}</p>}
      {actions && <div className="btn-row">{actions}</div>}
    </header>
  )
}

/** A titled region. The heading labels the section for screen readers. */
export function Section({
  title,
  level = 2,
  className,
  children,
}: {
  title?: ReactNode
  level?: 2 | 3
  className?: string
  children: ReactNode
}) {
  const id = useId()
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <section className={cx('section', className)} aria-labelledby={title ? id : undefined}>
      {title && <Heading id={id}>{title}</Heading>}
      {children}
    </section>
  )
}

import { Link, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { fmt, useStrings } from '../../shared/i18n'
import { withPage } from '../../domain/eventFilters'
import { strings } from './strings'

/**
 * Classic pager: Previous · 1 2 3 · Next, with the page in the URL (`?page=n`).
 * shortcut: lists every page number; fine for tens of pages, add ellipses if lists grow past ~10 pages.
 */
export function Pager({ page, pageCount, summary, onNavigate }: { page: number; pageCount: number; summary: string; onNavigate?: () => void }) {
  const t = useStrings(strings)
  const [params] = useSearchParams()
  const to = (n: number) => ({ search: withPage(params, n) })
  return (
    <nav className="pager" aria-label={t.pager.label}>
      <p className="pager__summary">{summary}</p>
      {pageCount > 1 && (
        <ul className="pager__list">
          <li>
            {page > 1 ? (
              <Link to={to(page - 1)} rel="prev" className="pager__step" onClick={onNavigate}>
                <ChevronLeft aria-hidden size={18} />
                {t.pager.previous}
              </Link>
            ) : (
              <span className="pager__step" aria-disabled="true">
                <ChevronLeft aria-hidden size={18} />
                {t.pager.previous}
              </span>
            )}
          </li>
          {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
            <li key={n}>
              <Link to={to(n)} className="pager__page" aria-current={n === page ? 'page' : undefined} aria-label={fmt(t.pager.page, { n })} onClick={onNavigate}>
                {n}
              </Link>
            </li>
          ))}
          <li>
            {page < pageCount ? (
              <Link to={to(page + 1)} rel="next" className="pager__step" onClick={onNavigate}>
                {t.pager.next}
                <ChevronRight aria-hidden size={18} />
              </Link>
            ) : (
              <span className="pager__step" aria-disabled="true">
                {t.pager.next}
                <ChevronRight aria-hidden size={18} />
              </span>
            )}
          </li>
        </ul>
      )}
    </nav>
  )
}

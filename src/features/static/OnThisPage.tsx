import { useId } from 'react'
import { useStrings } from '../../shared/i18n'
import { strings } from './strings'
import './static.css'

/** "On this page" box of in-page anchor links, for the aside of a `.split--aside-left` layout. */
export function OnThisPage({ items }: { items: { id: string; label: string }[] }) {
  const t = useStrings(strings)
  const titleId = useId()
  return (
    <aside>
      <nav className="panel on-this-page" aria-labelledby={titleId}>
        <h2 id={titleId} className="on-this-page__title">
          {t.onThisPage}
        </h2>
        <ul>
          {items.map((i) => (
            <li key={i.id}>
              <a href={`#${i.id}`}>{i.label}</a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}

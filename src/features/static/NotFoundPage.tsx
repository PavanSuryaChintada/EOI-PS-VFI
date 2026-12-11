import { useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { LinkButton, PageHeader } from '../../shared/ui'
import { strings } from './strings'
import './static.css'

export default function NotFoundPage() {
  const t = useStrings(strings)
  const c = useStrings(common)
  return (
    <>
      <PageHeader title={t.notFound.title} lede={t.notFound.lede} />
      <ul className="not-found-links">
        <li>
          <LinkButton to="/" variant="primary">
            {c.nav.home}
          </LinkButton>
        </li>
        <li>
          <LinkButton to="/info">{c.nav.information}</LinkButton>
        </li>
        <li>
          <LinkButton to="/events">{c.nav.events}</LinkButton>
        </li>
      </ul>
    </>
  )
}

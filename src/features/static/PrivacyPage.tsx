import { Link } from 'react-router-dom'
import { useStrings } from '../../shared/i18n'
import { StaticPage } from './StaticPage'
import { strings } from './strings'

export default function PrivacyPage() {
  const t = useStrings(strings)
  return (
    <StaticPage
      page={t.privacy}
      extra={{
        rights: (
          <ul>
            <li>
              <Link to="/account">{t.links.account}</Link>
            </li>
            <li>
              <Link to="/contact">{t.links.contact}</Link>
            </li>
          </ul>
        ),
      }}
    />
  )
}

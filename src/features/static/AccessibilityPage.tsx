import { Link } from 'react-router-dom'
import { useStrings } from '../../shared/i18n'
import { StaticPage } from './StaticPage'
import { strings } from './strings'

export default function AccessibilityPage() {
  const t = useStrings(strings)
  return (
    <StaticPage
      page={t.accessibility}
      extra={{
        report: (
          <p>
            <Link to="/contact">{t.links.contact}</Link>
          </p>
        ),
      }}
    />
  )
}

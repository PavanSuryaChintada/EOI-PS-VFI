import { useStrings } from '../../shared/i18n'
import { StaticPage } from './StaticPage'
import { strings } from './strings'

export default function TermsPage() {
  const t = useStrings(strings)
  return <StaticPage page={t.terms} />
}

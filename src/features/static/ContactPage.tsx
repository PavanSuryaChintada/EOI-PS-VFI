import { useStrings } from '../../shared/i18n'
import { EmergencyLines } from '../../shared/ui'
import { StaticPage } from './StaticPage'
import { strings } from './strings'

// Verified page (docs/research/SOURCES_VERIFIED.md, community_embassy).
const EMBASSY_CONSULAR_URL = 'https://www.indembassysweden.gov.in/page/consular-enquiries/'

export default function ContactPage() {
  const t = useStrings(strings)
  return (
    <StaticPage
      page={t.contact}
      extra={{
        emergency: <EmergencyLines />,
        embassy: (
          <p>
            <a href={EMBASSY_CONSULAR_URL}>{t.contact.embassyLink}</a>
          </p>
        ),
      }}
    />
  )
}

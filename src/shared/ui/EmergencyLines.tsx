import { useStrings } from '../i18n'
import { common } from '../strings'

/** "Emergency: call 112. Health advice: call 1177." with tap-to-call links. Header panel and home page. */
export function EmergencyLines() {
  const t = useStrings(common)
  return (
    <p className="emergency">
      <a href="tel:112">{t.emergency.line112}</a>
      <a href="tel:1177">{t.emergency.line1177}</a>
    </p>
  )
}

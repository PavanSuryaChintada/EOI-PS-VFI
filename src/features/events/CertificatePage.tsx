import { Link, useParams } from 'react-router-dom'
import { Printer } from 'lucide-react'
import { formatDate } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { useQuery } from '../../shared/useQuery'
import { Banner, BrandMark, Breadcrumbs, Button, ErrorState, Loading, PageHeader } from '../../shared/ui'
import { useSession } from '../../state/session'
import { useUi } from '../../state/ui'
import { fetchEvent, fetchRegistration } from './api'
import { strings } from './strings'
import './events.css'

/** Printable attendance certificate, only for people who checked in. Product mark only; no official emblems (R-21). */
export default function CertificatePage() {
  const { id = '' } = useParams()
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const userId = useSession((s) => s.user?.id)
  const displayName = useSession((s) => s.profile?.display_name)
  const q = useQuery(async () => {
    const [event, registration] = await Promise.all([fetchEvent(id), fetchRegistration(id, userId)])
    return { event, checkedIn: registration?.status === 'registered' && !!registration.checked_in_at }
  }, [id, userId])

  const crumbs = [{ label: c.nav.myEvents, to: '/my-events' }, { label: t.certificateTitle }]
  if (q.error) return <ErrorState onRetry={q.reload} />
  if (!q.data) return <Loading />
  const { event, checkedIn } = q.data

  return (
    <>
      <Breadcrumbs items={crumbs} />
      <PageHeader title={t.certificateTitle} meta={event?.title} />
      {!event || !checkedIn ? (
        <div className="stack">
          <Banner tone="info">{t.certificate.notCheckedIn}</Banner>
          <p>
            <Link to="/my-events">{t.feedback.backToMyEvents}</Link>
          </p>
        </div>
      ) : (
        <div className="stack-lg">
          <article className="certificate" aria-labelledby="certificate-title">
            <div className="certificate__brand">
              <BrandMark size={64} />
              <span>{c.siteName}</span>
            </div>
            <h2 id="certificate-title">{t.certificateTitle}</h2>
            <p className="certificate__body">
              {fmt(t.certificate.body, {
                name: displayName || t.certificate.participant,
                event: event.title,
                date: formatDate(event.starts_at, lang),
                organiser: event.organisers?.name ?? '',
              })}
            </p>
            <p className="certificate__issued">{fmt(t.certificate.issued, { date: formatDate(new Date().toISOString(), lang) })}</p>
            <p className="certificate__small">{t.certificate.smallPrint}</p>
          </article>
          <div className="btn-row no-print">
            <Button variant="primary" onClick={() => window.print()}>
              <Printer aria-hidden size={18} />
              {t.certificate.print}
            </Button>
            <Link to="/my-events">{t.feedback.backToMyEvents}</Link>
          </div>
        </div>
      )}
    </>
  )
}

import { useStrings } from '../../shared/i18n'
import { Breadcrumbs, LinkButton, PageHeader } from '../../shared/ui'
import { strings } from './strings'

/** Unknown topic or page: say so and offer the topic list. */
export function InfoNotFound() {
  const t = useStrings(strings)
  return (
    <>
      <Breadcrumbs items={[{ label: t.indexTitle, to: '/info' }, { label: t.notFoundTitle }]} />
      <PageHeader title={t.notFoundTitle} lede={t.notFoundBody} actions={<LinkButton to="/info">{t.browseTopics}</LinkButton>} />
    </>
  )
}

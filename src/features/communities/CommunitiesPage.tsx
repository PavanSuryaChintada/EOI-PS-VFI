import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fmt, useStrings } from '../../shared/i18n'
import { useQuery } from '../../shared/useQuery'
import { Banner, Breadcrumbs, EmptyState, ErrorState, Loading, PageHeader, Section } from '../../shared/ui'
import { useOnboarding } from '../../state/onboarding'
import { useSession } from '../../state/session'
import { pageCount, pageRange, parsePage } from '../../domain/eventFilters'
import { Pager } from '../events/Pager'
import { fetchGroups, suggestGroups, type Group } from './api'
import { GroupCard } from './GroupCard'
import { JoinButton } from './JoinButton'
import { strings } from './strings'
import '../events/events.css'

export default function CommunitiesPage() {
  const t = useStrings(strings)
  const userId = useSession((s) => s.user?.id)
  const profile = useSession((s) => s.profile)
  const guest = useOnboarding()
  const [error, setError] = useState<string | null>(null)
  const q = useQuery(() => fetchGroups(userId), [userId])
  // Signed in: the profile's choices; guest: the onboarding choices kept in this browser.
  const situation = profile ? profile.situation : guest.situation
  const municipality = profile ? profile.municipality_id : guest.municipalityId

  const card = (g: Group) => {
    const n = q.data?.members.get(g.id) ?? 0
    return (
      <GroupCard key={g.id} group={g} meta={n === 1 ? t.oneMember : fmt(t.members, { count: n })}>
        <JoinButton group={g} member={!!q.data?.joined.has(g.id)} onChange={q.reload} onError={setError} />
      </GroupCard>
    )
  }
  const suggested = q.data && situation ? suggestGroups(q.data, situation, municipality) : []
  const [params] = useSearchParams()
  const all = q.data?.groups ?? []
  const page = Math.min(parsePage(params), pageCount(all.length))
  const [first, last] = pageRange(page)

  return (
    <>
      <Breadcrumbs items={[{ label: t.listTitle }]} />
      <PageHeader title={t.listTitle} lede={t.lede} />
      {error && <Banner tone="error">{error}</Banner>}
      {q.error ? (
        <ErrorState onRetry={q.reload} />
      ) : !q.data ? (
        <Loading />
      ) : q.data.groups.length === 0 ? (
        <EmptyState title={t.empty} />
      ) : (
        <>
          {suggested.length > 0 && (
            <Section title={t.suggested}>
              <ul className="follow-grid">{suggested.map(card)}</ul>
            </Section>
          )}
          <Section title={t.all}>
            <ul className="follow-grid">{all.slice(first, last + 1).map(card)}</ul>
            <Pager page={page} pageCount={pageCount(all.length)} summary={fmt(t.showing, { from: first + 1, to: Math.min(last + 1, all.length), total: all.length })} />
          </Section>
        </>
      )}
    </>
  )
}

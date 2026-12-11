import { useState } from 'react'
import { formatDate } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import type { Tables } from '../../shared/db.types'
import { Badge, Card, DataTable, EmptyState, ErrorState, Loading, Pagination, Section } from '../../shared/ui'
import { useUi } from '../../state/ui'
import { AdminTop } from './ConsoleTop'
import { InvitationsPanel } from './InvitationsPanel'
import { invite } from './inviteStrings'
import { ReviewActions } from './ReviewActions'
import { strings } from './strings'
import { useAction } from './useAction'

type Organiser = Tables<'organisers'>
type Run = ReturnType<typeof useAction>['run']

function PendingOrganiser({ org, run, busy, onDone }: { org: Organiser; run: Run; busy: boolean; onDone: () => void }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const review = async (approve: boolean, note: string) => {
    await run(
      () => supabase.rpc('review_organiser', { p_organiser: org.id, p_approve: approve, p_note: note || undefined }),
      approve ? t.organiserApproved : t.organiserRejected,
    )
    onDone()
  }
  return (
    <Card as="li" className="card--accent">
      <h3>{org.name}</h3>
      <p className="meta-line">{fmt(t.applied, { date: formatDate(org.created_at, lang) })}</p>
      <dl className="detail-list">
        <div>
          <dt>{t.col.kind}</dt>
          <dd>{c.organiserKind[org.kind]}</dd>
        </div>
        <div>
          <dt>{t.website}</dt>
          <dd>{org.website ? <a href={org.website}>{org.website}</a> : t.noWebsite}</dd>
        </div>
        <div>
          <dt>{t.event.description}</dt>
          <dd className="prose-block">{org.description || '—'}</dd>
        </div>
      </dl>
      <ReviewActions busy={busy} onReview={(approve, note) => void review(approve, note)} />
    </Card>
  )
}

/** FR-13: organiser applications. Approving makes the applicant an organiser (review_organiser). */
export default function AdminOrganisersPage() {
  const t = useStrings(strings)
  const c = useStrings(common)
  const i = useStrings(invite)
  const lang = useUi((s) => s.lang)
  const { data, error, loading, reload } = useQuery(
    async () => unwrap(await supabase.from('organisers').select('*').order('created_at', { ascending: true })),
    [],
  )
  const { run, busy, banner } = useAction()
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 20

  const pending = (data ?? []).filter((o) => o.status === 'pending')
  const reviewed = (data ?? []).filter((o) => o.status !== 'pending')
  const totalPages = Math.ceil(reviewed.length / pageSize)
  const shown = reviewed.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <AdminTop title={t.organisersTitle} lede={t.organisersLede} refresh={data} />
      {banner}
      {loading && !data && <Loading />}
      {error && <ErrorState onRetry={reload} />}
      {data && (
        <div className="console-stack">
          <Section title={fmt(t.pendingOrganisers, { count: pending.length })}>
            {pending.length === 0 ? (
              <EmptyState title={t.pendingOrganisersEmpty} />
            ) : (
              <ul className="queue">
                {pending.map((o) => (
                  <PendingOrganiser key={o.id} org={o} run={run} busy={busy} onDone={reload} />
                ))}
              </ul>
            )}
          </Section>
          <Section title={t.reviewedOrganisers}>
            {reviewed.length === 0 ? (
              <EmptyState title={t.reviewedEmpty} />
            ) : (
              <>
                <DataTable
                  caption={fmt(t.reviewedCaption, { count: reviewed.length })}
                  rows={shown}
                  rowKey={(o) => o.id}
                  columns={[
                    { header: t.col.name, rowHeader: true, cell: (o) => o.name },
                    { header: t.col.kind, cell: (o) => c.organiserKind[o.kind] },
                    {
                      header: t.col.status,
                      cell: (o) => (o.status === 'approved' ? <Badge kind="verified" /> : <Badge kind="neutral">{c.approval[o.status]}</Badge>),
                    },
                    { header: t.col.reviewed, cell: (o) => <span className="cell-nowrap">{o.reviewed_at ? formatDate(o.reviewed_at, lang) : '—'}</span> },
                    { header: t.col.note, cell: (o) => o.review_note ?? '—' },
                  ]}
                />
                {totalPages > 1 && (
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                    pageSize={pageSize}
                    totalItems={reviewed.length}
                  />
                )}
              </>
            )}
          </Section>
          <InvitationsPanel roles={['organiser', 'content_admin']} lede={i.adminLede} />
        </div>
      )}
    </>
  )
}

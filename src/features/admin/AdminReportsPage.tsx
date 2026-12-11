import type { Enums, Tables } from '../../shared/db.types'
import { formatDate, formatDateTime } from '../../shared/format'
import { fmt, useLoc, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Badge, Button, Card, DataTable, EmptyState, ErrorState, Loading, Section } from '../../shared/ui'
import { useUi } from '../../state/ui'
import { AdminTop } from './ConsoleTop'
import { strings } from './strings'
import { useAction } from './useAction'

type Report = Tables<'reports'>

/** Reports plus the reported content for open ones (administrators can read hidden content). */
async function loadReports() {
  const reports = unwrap(await supabase.from('reports').select('*').order('created_at', { ascending: false }))
  const ids = (type: Enums<'report_target'>) => reports.filter((r) => r.status === 'open' && r.target_type === type).map((r) => r.target_id)
  const [posts, questions, events, items] = await Promise.all([
    supabase.from('community_posts').select('id, body, author_name, hidden, communities(name)').in('id', ids('community_post')),
    supabase.from('event_questions').select('id, body, author_name, hidden, events(title)').in('id', ids('event_question')),
    supabase.from('events').select('id, title, summary, status').in('id', ids('event')),
    supabase.from('info_items').select('id, title, summary, published').in('id', ids('info_item')),
  ])
  return { reports, posts: unwrap(posts), questions: unwrap(questions), events: unwrap(events), items: unwrap(items) }
}

type Loaded = Awaited<ReturnType<typeof loadReports>>
type Preview = { context: string | null; text: string; hidden: boolean }

/** FR-15, TC-13: open reports with a preview and Hide / Dismiss, then resolved reports. */
export default function AdminReportsPage() {
  const t = useStrings(strings)
  const c = useStrings(common)
  const loc = useLoc()
  const lang = useUi((s) => s.lang)
  const { data, error, loading, reload } = useQuery(loadReports, [])
  const { run, busy, banner } = useAction()

  const preview = (d: Loaded, r: Report): Preview | undefined => {
    switch (r.target_type) {
      case 'community_post': {
        const p = d.posts.find((x) => x.id === r.target_id)
        return p && { context: fmt(t.postContext, { author: p.author_name ?? t.someone, group: p.communities?.name ?? '' }), text: p.body, hidden: p.hidden }
      }
      case 'event_question': {
        const q = d.questions.find((x) => x.id === r.target_id)
        return q && { context: fmt(t.questionContext, { author: q.author_name ?? t.someone, event: q.events?.title ?? '' }), text: q.body, hidden: q.hidden }
      }
      case 'event': {
        const e = d.events.find((x) => x.id === r.target_id)
        return e && { context: null, text: `${e.title}\n${e.summary}`, hidden: e.status === 'rejected' }
      }
      case 'info_item': {
        const i = d.items.find((x) => x.id === r.target_id)
        return i && { context: null, text: `${loc(i.title)}\n${loc(i.summary)}`, hidden: !i.published }
      }
    }
  }

  const resolve = async (r: Report, action: 'hide' | 'dismiss') => {
    await run(() => supabase.rpc('resolve_report', { p_report: r.id, p_action: action }), action === 'hide' ? t.contentHidden : t.reportDismissed)
    reload()
  }

  const open = (data?.reports ?? []).filter((r) => r.status === 'open')
  const resolved = (data?.reports ?? []).filter((r) => r.status !== 'open')

  return (
    <>
      <AdminTop title={t.reportsTitle} lede={t.reportsLede} refresh={data} />
      {banner}
      {loading && !data && <Loading />}
      {error && <ErrorState onRetry={reload} />}
      {data && (
        <div className="console-stack">
          <Section title={fmt(t.openReports, { count: open.length })}>
            {open.length === 0 ? (
              <EmptyState title={t.openReportsEmpty} />
            ) : (
              <ul className="queue">
                {open.map((r) => {
                  const p = preview(data, r)
                  return (
                    <Card as="li" key={r.id} className="card--accent">
                      <h3>{c.reportTarget[r.target_type]}</h3>
                      <p className="meta-line">{fmt(t.reported, { date: formatDateTime(r.created_at, lang) })}</p>
                      <dl className="detail-list">
                        <div>
                          <dt>{t.reason}</dt>
                          <dd>{r.reason}</dd>
                        </div>
                      </dl>
                      <h4>{t.reportedContent}</h4>
                      {p ? (
                        <>
                          {p.context && <p className="meta-line">{p.context}</p>}
                          <blockquote className="reported-quote">{p.text}</blockquote>
                          {p.hidden && <Badge kind="neutral">{t.alreadyHidden}</Badge>}
                        </>
                      ) : (
                        <p>{t.contentMissing}</p>
                      )}
                      <div className="btn-row">
                        <Button variant="danger" disabled={busy} onClick={() => void resolve(r, 'hide')}>
                          {t.hide}
                        </Button>
                        <Button disabled={busy} onClick={() => void resolve(r, 'dismiss')}>
                          {t.dismiss}
                        </Button>
                      </div>
                    </Card>
                  )
                })}
              </ul>
            )}
          </Section>
          <Section title={t.resolvedReports}>
            {resolved.length === 0 ? (
              <EmptyState title={t.resolvedEmpty} />
            ) : (
              <DataTable
                caption={fmt(t.resolvedCaption, { count: resolved.length })}
                rows={resolved}
                rowKey={(r) => r.id}
                columns={[
                  { header: t.col.type, rowHeader: true, cell: (r) => c.reportTarget[r.target_type] },
                  { header: t.col.reason, cell: (r) => r.reason },
                  { header: t.col.status, cell: (r) => <Badge kind="neutral">{c.reportStatus[r.status]}</Badge> },
                  { header: t.col.resolved, cell: (r) => <span className="cell-nowrap">{r.resolved_at ? formatDate(r.resolved_at, lang) : '—'}</span> },
                ]}
              />
            )}
          </Section>
        </div>
      )}
    </>
  )
}

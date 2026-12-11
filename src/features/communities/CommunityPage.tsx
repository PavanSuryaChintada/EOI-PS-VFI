import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { formatDateTime } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Banner, Breadcrumbs, Button, EmptyState, ErrorState, Loading, PageHeader, Section, TextArea } from '../../shared/ui'
import { useSession } from '../../state/session'
import { useUi } from '../../state/ui'
import { ReportForm } from '../events/parts'
import { fetchGroups } from './api'
import { JoinButton } from './JoinButton'
import { strings } from './strings'
import '../events/events.css'

function Posts({ groupId }: { groupId: string }) {
  const t = useStrings(strings)
  const lang = useUi((s) => s.lang)
  const userId = useSession((s) => s.user?.id)
  const [body, setBody] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Hidden posts are filtered by RLS (only their author still sees them).
  const q = useQuery(
    async () => unwrap(await supabase.from('community_posts').select('id, author_id, author_name, body, created_at').eq('community_id', groupId).order('created_at', { ascending: false })),
    [groupId],
  )

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!body.trim() || !userId) return
    setError(null)
    const res = await supabase.from('community_posts').insert({ community_id: groupId, author_id: userId, body: body.trim() })
    if (res.error) return setError(t.failed)
    setBody('')
    setNotice(t.published)
    q.reload()
  }

  return (
    <>
      <form className="form-stack" onSubmit={submit} noValidate>
        <TextArea label={t.write} help={t.writeHelp} error={error ?? undefined} value={body} maxLength={2000} rows={4} onChange={(e) => setBody(e.target.value)} />
        <div className="btn-row">
          <Button type="submit" variant="primary" disabled={!body.trim()}>
            {t.publish}
          </Button>
          {notice && <p role="status">{notice}</p>}
        </div>
      </form>
      {q.error ? (
        <ErrorState onRetry={q.reload} />
      ) : !q.data ? (
        <Loading />
      ) : q.data.length === 0 ? (
        <p className="text-muted">{t.noPosts}</p>
      ) : (
        <ul className="plain-list post-list">
          {q.data.map((p) => (
            <li key={p.id} className="stack-sm">
              <p className="question__author">
                {p.author_name} · <time dateTime={p.created_at}>{formatDateTime(p.created_at, lang)}</time>
              </p>
              <p>{p.body}</p>
              {p.author_id !== userId && <ReportForm targetType="community_post" targetId={p.id} label={t.report} />}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export default function CommunityPage() {
  const { slug = '' } = useParams()
  const t = useStrings(strings)
  const c = useStrings(common)
  const userId = useSession((s) => s.user?.id)
  const [error, setError] = useState<string | null>(null)
  const q = useQuery(() => fetchGroups(userId), [userId])

  if (q.error) return <ErrorState onRetry={q.reload} />
  if (!q.data) return <Loading />
  const group = q.data.groups.find((g) => g.slug === slug)
  if (!group)
    return (
      <>
        <Breadcrumbs items={[{ label: t.listTitle, to: '/groups' }, { label: t.notFoundTitle }]} />
        <PageHeader title={t.notFoundTitle} lede={t.notFoundBody} />
        <p>
          <Link to="/groups">{t.backToGroups}</Link>
        </p>
      </>
    )

  const member = q.data.joined.has(group.id)
  const n = q.data.members.get(group.id) ?? 0
  const join = <JoinButton group={group} member={member} onChange={q.reload} onError={setError} />

  return (
    <>
      <Breadcrumbs items={[{ label: t.listTitle, to: '/groups' }, { label: group.name }]} />
      <PageHeader
        title={group.name}
        meta={`${c.sourceKind[group.kind]} · ${n === 1 ? t.oneMember : fmt(t.members, { count: n })}`}
        lede={group.description}
        actions={join}
      />
      {error && <Banner tone="error">{error}</Banner>}
      <Section title={t.posts}>
        {member ? (
          <Posts groupId={group.id} />
        ) : (
          <EmptyState title={t.joinToRead} action={join}>
            <p>{t.joinToReadBody}</p>
          </EmptyState>
        )}
      </Section>
    </>
  )
}

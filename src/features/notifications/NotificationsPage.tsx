import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Tables } from '../../shared/db.types'
import { formatDateTime } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Badge, Banner, Breadcrumbs, Button, EmptyState, ErrorState, LinkButton, Loading, PageHeader } from '../../shared/ui'
import { useSession } from '../../state/session'
import { useUi } from '../../state/ui'
import { strings } from './strings'
import '../events/events.css'

type Row = Tables<'notifications'> & { events: { starts_at: string } | null }

/** Where a notification leads: the event, or the organiser console for review results. */
function target(n: Row): string {
  if (n.kind === 'review_result') return n.event_id ? `/organiser/events/${n.event_id}` : '/organiser'
  return n.event_id ? `/events/${n.event_id}` : '/notifications'
}

export default function NotificationsPage() {
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const userId = useSession((s) => s.user?.id)
  const [error, setError] = useState(false)

  const q = useQuery(async (): Promise<Row[]> => {
    if (!userId) return []
    return unwrap(
      await supabase
        .from('notifications')
        .select('*, events(starts_at)')
        .eq('user_id', userId)
        .lte('due_at', new Date().toISOString())
        .order('due_at', { ascending: false }),
    )
  }, [userId])

  const markRead = async (ids: string[]) => {
    setError(false)
    const res = await supabase.from('notifications').update({ read_at: new Date().toISOString() }).in('id', ids)
    if (res.error) setError(true)
    q.reload()
  }

  const text = (n: Row): string | null => {
    switch (n.kind) {
      case 'reminder':
        return n.events ? fmt(t.startsAt, { when: formatDateTime(n.events.starts_at, lang) }) : null
      case 'event_update':
        return n.body
      case 'event_cancelled':
        return t.cancelled
      case 'review_result':
        if (n.event_id) return n.body === 'approved' ? t.eventApproved : t.eventRejected
        return n.body === 'approved' ? t.organiserApproved : t.organiserRejected
    }
  }

  const unread = (q.data ?? []).filter((n) => !n.read_at)

  return (
    <>
      <Breadcrumbs items={[{ label: t.title }]} />
      <PageHeader
        title={t.title}
        lede={t.lede}
        actions={unread.length > 0 && <Button onClick={() => void markRead(unread.map((n) => n.id))}>{t.markAllRead}</Button>}
      />
      {error && <Banner tone="error">{t.failed}</Banner>}
      {q.error ? (
        <ErrorState onRetry={q.reload} />
      ) : !q.data ? (
        <Loading />
      ) : q.data.length === 0 ? (
        <EmptyState title={t.emptyTitle} action={<LinkButton to="/events">{t.browse}</LinkButton>}>
          <p>{t.emptyBody}</p>
        </EmptyState>
      ) : (
        <ul className="plain-list notification-list">
          {q.data.map((n) => (
            <li key={n.id} data-unread={!n.read_at}>
              <div className="notification__text">
                <p className="notification__kind">
                  <span>{c.notificationKind[n.kind]}</span>
                  <span aria-hidden>·</span>
                  <time dateTime={n.due_at}>{formatDateTime(n.due_at, lang)}</time>
                  {!n.read_at && <Badge kind="neutral">{t.unread}</Badge>}
                </p>
                <p className="notification__title">
                  <Link to={target(n)}>{n.title}</Link>
                </p>
                {text(n) && <p>{text(n)}</p>}
              </div>
              {!n.read_at && (
                <Button variant="text" onClick={() => void markRead([n.id])}>
                  {t.markRead}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

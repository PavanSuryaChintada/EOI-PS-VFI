import { useState } from 'react'
import { Link } from 'react-router-dom'
import { fmt, useLoc, useStrings } from '../../shared/i18n'
import { supabase, unwrap } from '../../shared/supabase'
import { Banner, Button, EmptyState, ErrorState, LinkButton, Loading } from '../../shared/ui'
import { useQuery } from '../../shared/useQuery'
import { strings } from './strings'

const loadSaved = async () =>
  unwrap(
    await supabase
      .from('saved_items')
      .select('info_item_id, info_items(slug, area_id, title, info_areas(title))')
      .order('created_at', { ascending: false }),
  )

export function SavedSection({ userId }: { userId: string }) {
  const t = useStrings(strings)
  const loc = useLoc()
  const saved = useQuery(loadSaved, [userId])
  const [status, setStatus] = useState<'removed' | 'removeFailed' | null>(null)

  async function remove(infoItemId: string) {
    const { error } = await supabase.from('saved_items').delete().eq('user_id', userId).eq('info_item_id', infoItemId)
    setStatus(error ? 'removeFailed' : 'removed')
    if (!error) saved.reload()
  }

  // An item an administrator unpublished is no longer readable; skip it.
  const rows = (saved.data ?? []).flatMap((r) => (r.info_items ? [{ id: r.info_item_id, ...r.info_items }] : []))

  return (
    <>
      <p>{t.saved.intro}</p>
      {status && <Banner tone={status === 'removed' ? 'success' : 'error'}>{t.saved[status]}</Banner>}
      {saved.loading && !saved.data ? (
        <Loading />
      ) : saved.error ? (
        <ErrorState onRetry={saved.reload} />
      ) : rows.length === 0 ? (
        <EmptyState title={t.saved.emptyTitle} action={<LinkButton to="/info">{t.saved.browse}</LinkButton>}>
          <p>{t.saved.emptyBody}</p>
        </EmptyState>
      ) : (
        <ul className="account-saved">
          {rows.map((r) => {
            const title = loc(r.title)
            return (
              <li key={r.id}>
                <span className="account-saved__text">
                  <Link to={`/info/${r.area_id}/${r.slug}`}>{title}</Link>
                  <span className="text-muted text-small">{loc(r.info_areas?.title)}</span>
                </span>
                <Button aria-label={fmt(t.saved.removeLabel, { title })} onClick={() => void remove(r.id)}>
                  {t.saved.remove}
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

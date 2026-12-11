import { fmt, useStrings } from '../i18n'
import { formatDate, isStale, STALE_AFTER_DAYS } from '../format'
import { common } from '../strings'
import { useUi } from '../../state/ui'
import { Badge } from './Badge'

/** "Source: Skatteverket · checked 11 Dec 2026", plus a stale warning when the check is older than the threshold. */
export function SourceLine({
  publisher,
  url,
  checkedAt,
  staleAfterDays = STALE_AFTER_DAYS,
}: {
  publisher: string
  url: string
  checkedAt: string
  staleAfterDays?: number
}) {
  const t = useStrings(common)
  const lang = useUi((s) => s.lang)
  return (
    <div className="source-line">
      <p>
        {t.source.source}: <a href={url}>{publisher}</a> · {fmt(t.source.checked, { date: formatDate(checkedAt, lang) })}
      </p>
      {isStale(checkedAt, staleAfterDays) && (
        <p className="cluster">
          <Badge kind="stale" />
          <span>{fmt(t.source.staleWarning, { days: staleAfterDays })}</span>
        </p>
      )}
    </div>
  )
}

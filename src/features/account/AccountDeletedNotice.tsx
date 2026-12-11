import { useLocation } from 'react-router-dom'
import { useStrings } from '../../shared/i18n'
import { Banner } from '../../shared/ui'
import { strings } from './strings'

/** Router state key AccountPage sets when it navigates home after deleting the account. */
export const ACCOUNT_DELETED = 'accountDeleted'

/** "Your account and data have been deleted." Render on the page AccountPage navigates to ('/'). */
export function AccountDeletedNotice() {
  const t = useStrings(strings)
  const state: unknown = useLocation().state
  const deleted = typeof state === 'object' && state !== null && ACCOUNT_DELETED in state
  return deleted ? <Banner tone="success">{t.data.deletedNotice}</Banner> : null
}

import type { ReactNode } from 'react'
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { useStrings } from '../i18n'
import { common } from '../strings'

export type BannerTone = 'info' | 'success' | 'warning' | 'error'

const ICONS = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleAlert }

/** Status message: icon + text + colour. Warning and error interrupt screen readers (role=alert). */
export function Banner({ tone, title, children }: { tone: BannerTone; title?: ReactNode; children?: ReactNode }) {
  const t = useStrings(common)
  const Icon = ICONS[tone]
  return (
    <div className={`banner banner--${tone}`} role={tone === 'warning' || tone === 'error' ? 'alert' : 'status'}>
      <Icon className="banner__icon" aria-hidden size={22} />
      <div className="banner__body">
        <span className="visually-hidden">{t.status[tone]}: </span>
        {title && <p className="banner__title">{title}</p>}
        {children && <div>{children}</div>}
      </div>
    </div>
  )
}

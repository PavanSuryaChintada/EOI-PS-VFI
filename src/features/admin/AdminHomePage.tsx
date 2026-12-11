import { useSession } from '../../state/session'
import { ContentDashboard } from './ContentDashboard'
import { ImpactDashboard } from './ImpactDashboard'

/** /admin: content admins get the content dashboard (D-32); administrators and super admins the impact dashboard. */
export default function AdminHomePage() {
  const role = useSession((s) => s.role)
  return role === 'content_admin' ? <ContentDashboard /> : <ImpactDashboard />
}

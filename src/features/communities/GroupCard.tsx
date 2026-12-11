import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../shared/ui'
import type { Group } from './api'

/** Group summary card: name, Official/Community badge, description, then optional actions. */
export function GroupCard({ group, eyebrow, meta, children }: { group: Group; eyebrow?: string; meta?: ReactNode; children?: ReactNode }) {
  return (
    <li className="card card--accent group-card">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <div className="group-card__head">
        <h3 className="card-title">
          <Link to={`/groups/${group.slug}`}>{group.name}</Link>
        </h3>
        <Badge kind={group.kind} />
      </div>
      <p>{group.description}</p>
      {(meta || children) && (
        <div className="group-card__actions">
          {meta && <span className="text-muted">{meta}</span>}
          {children}
        </div>
      )}
    </li>
  )
}

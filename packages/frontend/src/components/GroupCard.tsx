import { Link } from 'react-router-dom'
import type { GroupListItem } from '../types/api'

interface GroupCardProps {
  group: GroupListItem
}

export function GroupCard({ group }: GroupCardProps) {
  return (
    <Link to={`/groups/${group.id}`} className="card animate-in">
      <h3 className="card-title">{group.name}</h3>
      {group.description ? (
        <p className="card-description">{group.description}</p>
      ) : (
        <p className="card-description" style={{ fontStyle: 'italic' }}>
          Sin descripción
        </p>
      )}
      <div className="card-meta">
        <span className="badge badge-primary">
          {group.memberCount}{' '}
          {group.memberCount === 1 ? 'miembro' : 'miembros'}
        </span>
        <span className="badge">{group.currency}</span>
      </div>
    </Link>
  )
}

import type { DashboardSocketStatus } from '../../hooks/useManagerDashboardSocket'
import { Badge, type Tone } from '../ui/Badge'

const STATUTS: Record<
  DashboardSocketStatus,
  { libelle: string; court: string; tone: Tone; pastille: string }
> = {
  connecting: {
    libelle: 'Connexion…',
    court: 'Connexion…',
    tone: 'warning',
    pastille: 'bg-accent-500 animate-pulse',
  },
  connected: {
    libelle: 'Temps réel connecté',
    court: 'Temps réel',
    tone: 'success',
    pastille: 'bg-emerald-500',
  },
  disconnected: {
    libelle: 'Reconnexion en cours…',
    court: 'Reconnexion…',
    tone: 'warning',
    pastille: 'bg-accent-500 animate-pulse',
  },
  denied: {
    libelle: 'Temps réel refusé',
    court: 'Refusé',
    tone: 'danger',
    pastille: 'bg-danger',
  },
}

export function SocketBadge({ status }: { status: DashboardSocketStatus }) {
  const { libelle, court, tone, pastille } = STATUTS[status]
  return (
    <span role="status">
      <Badge tone={tone}>
        <span aria-hidden="true" className={`size-2 rounded-full ${pastille}`} />
        <span className="hidden sm:inline">{libelle}</span>
        <span className="sm:hidden">{court}</span>
      </Badge>
    </span>
  )
}

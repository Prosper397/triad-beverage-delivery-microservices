import { Badge, type Tone } from '@/components/ui/Badge'

import type { DashboardSocketStatus } from '../hooks/useManagerDashboardSocket'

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
    libelle: 'Mises à jour en direct',
    court: 'En direct',
    tone: 'success',
    pastille: 'bg-success',
  },
  disconnected: {
    libelle: 'Reconnexion en cours…',
    court: 'Reconnexion…',
    tone: 'warning',
    pastille: 'bg-accent-500 animate-pulse',
  },
  denied: {
    libelle: 'Mises à jour en direct indisponibles',
    court: 'Indisponible',
    tone: 'danger',
    pastille: 'bg-danger',
  },
}

export function SocketBadge({ status }: { status: DashboardSocketStatus }) {
  const { libelle, court, tone, pastille } = STATUTS[status]
  return (
    <span role="status">
      <Badge tone={tone}>
        <span aria-hidden="true" className="relative mx-1 grid size-2">
          {status === 'connected' ? (
            <span className="absolute inset-0 animate-direct rounded-full bg-success motion-reduce:hidden" />
          ) : null}
          <span className={`size-2 rounded-full ${pastille}`} />
        </span>
        <span className="hidden sm:inline">{libelle}</span>
        <span className="sm:hidden">{court}</span>
      </Badge>
    </span>
  )
}

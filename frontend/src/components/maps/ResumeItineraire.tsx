import { Clock, Route } from 'lucide-react'

import { Badge } from '@/components/ui/Badge'
import { formatDistance, formatDuree } from '@/utils/format'

/** Distance (m) et durée (s) renvoyées par l'API d'itinéraire. */
export function ResumeItineraire({
  itineraire,
}: {
  itineraire: { distance: number; duration: number }
}) {
  return (
    <p
      role="status"
      className="flex animate-fade flex-wrap items-center gap-2 text-sm text-slate-700"
    >
      Trajet :
      <Badge tone="info" icon={Route}>
        {formatDistance(itineraire.distance / 1_000)}
      </Badge>
      <Badge tone="info" icon={Clock}>
        {formatDuree(itineraire.duration)}
      </Badge>
    </p>
  )
}

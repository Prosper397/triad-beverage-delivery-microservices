import { Receipt } from 'lucide-react'

import type { Livraison } from '../../api/agent'
import type { ApiResource } from '../../hooks/useApiResource'
import { formatDateTime, formatFcfa } from '../../utils/format'
import { RetryError } from '../RetryError'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { SkeletonList } from '../ui/Skeleton'

export function MesVentesCard({ ventes }: { ventes: ApiResource<Livraison[]> }) {
  return (
    <Card id="ventes">
      <CardHeader
        icon={Receipt}
        title="Mes ventes directes"
        subtitle="Ventes que vous avez saisies"
      />
      <div className="mt-4">
        {ventes.error && !ventes.data ? (
          <RetryError
            message={ventes.error}
            onRetry={() => {
              void ventes.reload()
            }}
          />
        ) : !ventes.data ? (
          <SkeletonList />
        ) : ventes.data.length === 0 ? (
          <EmptyState icon={Receipt} title="Aucune vente enregistrée">
            Vos ventes directes apparaîtront ici après la saisie.
          </EmptyState>
        ) : (
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {ventes.data.map((vente) => (
              <li key={vente.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    #{vente.id} · {vente.client_telephone}
                  </p>
                  <p className="text-sm text-slate-600">
                    {formatDateTime(vente.date_heure)} ·{' '}
                    {vente.point_depot ?? 'Dépôt non renseigné'}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-bold text-slate-900">
                  {formatFcfa(vente.montant_percu)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}

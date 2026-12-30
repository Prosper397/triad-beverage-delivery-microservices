import { Receipt } from 'lucide-react'

import { Card, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ResourceView } from '@/components/ui/ResourceView'
import { SkeletonList } from '@/components/ui/Skeleton'
import type { ApiResource } from '@/hooks/useApiResource'
import type { Livraison } from '@/types'
import { formatDateTime, formatFcfa } from '@/utils/format'

export function MesVentesCard({ ventes }: { ventes: ApiResource<Livraison[]> }) {
  return (
    <Card id="ventes">
      <CardHeader
        icon={Receipt}
        title="Mes ventes directes"
        subtitle="Ventes que vous avez saisies"
      />
      <div className="mt-4">
        <ResourceView resource={ventes} skeleton={<SkeletonList rows={5} />}>
          {(liste) =>
            liste.length === 0 ? (
              <EmptyState icon={Receipt} title="Aucune vente enregistrée">
                Vos ventes directes apparaîtront ici après la saisie.
              </EmptyState>
            ) : (
              <ul className="max-h-96 divide-y divide-line overflow-y-auto">
                {liste.map((vente) => (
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
            )
          }
        </ResourceView>
      </div>
    </Card>
  )
}

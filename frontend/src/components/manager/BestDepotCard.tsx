import { MapPin } from 'lucide-react'

import type { ProfitableDepot } from '../../api/manager'
import type { ApiResource } from '../../hooks/useApiResource'
import { formatFcfa } from '../../utils/format'
import { ResourceView } from '../ResourceView'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { Skeleton } from '../ui/Skeleton'

/** Dépôt au plus gros montant livré, toutes périodes confondues. */
export function BestDepotCard({ depots }: { depots: ApiResource<ProfitableDepot[]> }) {
  return (
    <Card>
      <ResourceView resource={depots} skeleton={<Skeleton className="h-12 w-full" />}>
        {([depot]) =>
          depot ? (
            <CardHeader
              icon={MapPin}
              title={depot.nom}
              subtitle={`Point de dépôt le plus rentable · ${depot.adresse ?? 'Adresse non renseignée'}`}
              action={
                <div className="sm:text-right">
                  <p className="font-display text-xl font-bold text-slate-900">
                    {formatFcfa(depot.chiffre_affaires)}
                  </p>
                  <p className="text-xs text-slate-600">
                    {depot.nb_livraisons} livraison{depot.nb_livraisons > 1 ? 's' : ''}, depuis
                    l’ouverture
                  </p>
                </div>
              }
            />
          ) : (
            <EmptyState icon={MapPin} title="Aucun dépôt rentable pour l’instant">
              Aucune livraison n’a encore été livrée.
            </EmptyState>
          )
        }
      </ResourceView>
    </Card>
  )
}

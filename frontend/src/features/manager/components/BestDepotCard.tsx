import { MapPin } from 'lucide-react'

import { Card, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Montant } from '@/components/ui/Montant'
import { ResourceView } from '@/components/ui/ResourceView'
import { Skeleton } from '@/components/ui/Skeleton'
import type { ApiResource } from '@/hooks/useApiResource'
import type { ProfitableDepot } from '@/types'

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
                  <p>
                    <Montant valeur={depot.chiffre_affaires} className="text-2xl text-slate-900" />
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

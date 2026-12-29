import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import { managerApiRoutes, type DepotGestion } from '../api/manager'
import { DepotModal } from '../components/manager/DepotModal'
import { PageHeader } from '../components/manager/PageHeader'
import { OsmMap } from '../components/maps/OsmMap'
import { ResourceView } from '../components/ResourceView'
import { Button, IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DataTable, type Column } from '../components/ui/DataTable'
import { EmptyState } from '../components/ui/EmptyState'
import { ConfirmDialog } from '../components/ui/Modal'
import { NonRenseigne } from '../components/ui/NonRenseigne'
import { Skeleton } from '../components/ui/Skeleton'
import { useToast } from '../components/ui/toastContext'
import { useApiResource } from '../hooks/useApiResource'
import { useSuppression } from '../hooks/useSuppression'
import { depotLePlusProche, depotParDefaut, distanceKm } from '../utils/depots'
import { formatDistance } from '../utils/format'

export function DepotsPage() {
  const toast = useToast()
  const depots = useApiResource(managerApiRoutes.depots)
  /** Dépôt en édition, « nouveau » pour une création, null si fermé. */
  const [edition, setEdition] = useState<DepotGestion | 'nouveau' | null>(null)
  const suppression = useSuppression<DepotGestion>(managerApiRoutes.supprimerDepot, (depot) => {
    toast(`« ${depot.nom} » supprimé`)
    void depots.reload()
  })

  const liste = useMemo(() => depots.data ?? [], [depots.data])
  const principal = depotParDefaut(liste)
  const reperes = useMemo(
    () =>
      liste.map((depot) => ({
        id: String(depot.id),
        position: { lat: depot.latitude, lng: depot.longitude },
        title: depot.nom,
      })),
    [liste],
  )

  const voisin = (depot: DepotGestion) =>
    depotLePlusProche(
      depot,
      liste.filter((autre) => autre.id !== depot.id),
    )

  const colonnes: ReadonlyArray<Column<DepotGestion>> = [
    {
      key: 'nom',
      header: 'Dépôt',
      sortValue: (depot) => depot.nom,
      render: (depot) => (
        <span className="block max-w-72">
          <span className="block font-semibold text-slate-900">{depot.nom}</span>
          <span className="block text-xs text-slate-600">
            {depot.adresse ?? 'Adresse non renseignée'}
          </span>
        </span>
      ),
    },
    {
      key: 'gps',
      header: 'Position (carte)',
      render: (depot) => (
        <span className="whitespace-nowrap text-xs">
          {depot.latitude.toFixed(4)} / {depot.longitude.toFixed(4)}
        </span>
      ),
    },
    {
      key: 'centre',
      header: 'Au dépôt principal',
      align: 'right',
      sortValue: (depot) => (principal ? distanceKm(principal, depot) : null),
      render: (depot) =>
        !principal || depot.id === principal.id
          ? 'Dépôt principal'
          : formatDistance(distanceKm(principal, depot)),
    },
    {
      key: 'voisin',
      header: 'Dépôt le plus proche',
      render: (depot) => {
        const proche = voisin(depot)
        return proche ? (
          `${proche.nom} (${formatDistance(distanceKm(depot, proche))})`
        ) : (
          <NonRenseigne raison="C’est le seul point de dépôt enregistré">Aucun autre</NonRenseigne>
        )
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (depot) => (
        <span className="flex justify-end">
          <IconButton
            icon={Pencil}
            label={`Modifier ${depot.nom}`}
            onClick={() => setEdition(depot)}
          />
          <IconButton
            icon={Trash2}
            tone="danger"
            label={`Supprimer ${depot.nom}`}
            onClick={() => suppression.choisir(depot)}
          />
        </span>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        surtitre="Réseau"
        title="Dépôts"
        subtitle="Les lieux où les commandes sont préparées et remises aux clients"
        actions={
          <Button icon={Plus} onClick={() => setEdition('nouveau')}>
            Ajouter un dépôt
          </Button>
        }
      />
      <ResourceView
        resource={depots}
        skeleton={
          <div role="status" aria-label="Chargement des dépôts" className="space-y-6">
            <Skeleton className="h-80 rounded-2xl" />
            <Skeleton className="h-72 rounded-2xl" />
          </div>
        }
      >
        {() => (
          <div className="space-y-6">
            {liste.length > 0 ? (
              <Card>
                <OsmMap markers={reperes} heightClassName="h-80" />
              </Card>
            ) : null}
            <Card>
              <DataTable
                label="Dépôts"
                rows={liste}
                columns={colonnes}
                rowKey={(depot) => depot.id}
                initialSort={{ key: 'centre', descending: false }}
                minWidth="min-w-[54rem]"
                empty={
                  <EmptyState
                    icon={MapPin}
                    title="Aucun point de dépôt"
                    action={
                      <Button icon={Plus} onClick={() => setEdition('nouveau')}>
                        Ajouter un dépôt
                      </Button>
                    }
                  >
                    Ajoutez un dépôt pour permettre les commandes.
                  </EmptyState>
                }
              />
            </Card>
          </div>
        )}
      </ResourceView>

      {edition ? (
        <DepotModal
          depot={edition === 'nouveau' ? null : edition}
          onClose={() => setEdition(null)}
          onSaved={(message) => {
            setEdition(null)
            toast(message)
            void depots.reload()
          }}
        />
      ) : null}
      {suppression.cible ? (
        <ConfirmDialog
          title="Supprimer ce dépôt ?"
          message={`Les clients ne pourront plus commander à « ${suppression.cible.nom} ».`}
          confirmLabel="Supprimer"
          busy={suppression.busy}
          error={suppression.erreur}
          onConfirm={() => {
            void suppression.confirmer()
          }}
          onCancel={() => suppression.choisir(null)}
        />
      ) : null}
    </>
  )
}

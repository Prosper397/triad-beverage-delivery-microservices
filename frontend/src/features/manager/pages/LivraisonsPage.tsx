import { Ban, Bike, CircleCheck, Clock, SearchX, Truck, UserRoundCheck } from 'lucide-react'
import { useMemo, useState } from 'react'

import { managerApiRoutes } from '@/api'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { SearchInput } from '@/components/ui/Field'
import { ConfirmDialog } from '@/components/ui/Modal'
import { ResourceView } from '@/components/ui/ResourceView'
import { StatCard } from '@/components/ui/StatCard'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toastContext'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import type { Sale } from '@/types'

import { AssignerModal } from '../components/AssignerModal'
import { ExportCsvButton } from '../components/ExportCsvButton'
import { PageHeader } from '../components/PageHeader'
import { VENTES_COLUMNS } from '../components/ventesColumns'
import { useSuppression } from '../hooks/useSuppression'
import { useManagerContext } from '../managerContext'

type Filtre = 'tous' | 'en_attente' | 'en_cours' | 'livree' | 'annulee'

export function LivraisonsPage() {
  const { ventes } = useManagerContext()
  const [statut, setStatut] = useState<Filtre>('tous')
  const [recherche, setRecherche] = useState('')
  const [aAssigner, setAAssigner] = useState<Sale | null>(null)
  const toast = useToast()
  const annulation = useSuppression<Sale>(
    async (id) => {
      await managerApiRoutes.annulerLivraison(id)
    },
    ({ id }) => {
      toast(`Livraison #${id} annulée`)
      void ventes.reload()
    },
    'Annulation impossible.',
  )
  const { choisir: choisirAnnulation } = annulation
  const rechercheStable = useDebouncedValue(recherche)

  const compte = useMemo(() => {
    const total = { tous: 0, en_attente: 0, en_cours: 0, livree: 0, annulee: 0 }
    for (const vente of ventes.data ?? []) {
      // Une livraison annulée ne compte pas dans l'activité.
      if (vente.statut !== 'annulee') total.tous += 1
      if (vente.statut in total) total[vente.statut as Filtre] += 1
    }
    return total
  }, [ventes.data])

  const lignes = useMemo(() => {
    const terme = rechercheStable.trim().toLowerCase()
    return (ventes.data ?? []).filter((vente) => {
      if (statut !== 'tous' && vente.statut !== statut) return false
      if (!terme) return true
      return [
        String(vente.id),
        vente.client_telephone,
        vente.agent ?? '',
        vente.point_depot ?? '',
      ].some((valeur) => valeur.toLowerCase().includes(terme))
    })
  }, [ventes.data, statut, rechercheStable])

  // Après le statut : l'action reste visible sans défiler sur mobile.
  const colonnes = useMemo<Column<Sale>[]>(
    () =>
      VENTES_COLUMNS.toSpliced(2, 0, {
        key: 'action',
        header: 'Action',
        render: (vente) =>
          vente.statut === 'en_attente' ? (
            <Button
              variant="secondary"
              size="sm"
              icon={UserRoundCheck}
              aria-label={`Assigner la livraison #${vente.id}`}
              onClick={() => setAAssigner(vente)}
            >
              Assigner
            </Button>
          ) : vente.statut === 'en_cours' ? (
            <Button
              variant="ghost"
              size="sm"
              icon={Ban}
              aria-label={`Annuler la livraison #${vente.id}`}
              onClick={() => choisirAnnulation(vente)}
            >
              Annuler
            </Button>
          ) : null,
      }),
    [choisirAnnulation],
  )

  const nombre = (valeur: number) => (ventes.data ? String(valeur) : null)

  return (
    <>
      <PageHeader
        surtitre="Activité"
        title="Livraisons"
        subtitle="Suivez chaque commande jusqu’à sa livraison (200 dernières)"
        actions={<ExportCsvButton ventes={ventes.data ? lignes : null} />}
      />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Livraisons" teinte="neutre" value={nombre(compte.tous)} icon={Truck} />
        <StatCard
          label="En attente"
          teinte="agents"
          value={nombre(compte.en_attente)}
          icon={Clock}
        />
        <StatCard
          label="En cours"
          teinte="livraisons"
          value={nombre(compte.en_cours)}
          icon={Bike}
        />
        <StatCard
          label="Livrées"
          teinte="argent"
          value={nombre(compte.livree)}
          icon={CircleCheck}
        />
      </div>
      <Card>
        <SearchInput
          value={recherche}
          onChange={setRecherche}
          label="Rechercher par n°, téléphone, agent ou dépôt"
          className="mb-3"
        />
        <Tabs<Filtre>
          label="Filtrer par statut"
          value={statut}
          onChange={setStatut}
          tabs={[
            { value: 'tous', label: 'Toutes' },
            { value: 'en_attente', label: 'En attente' },
            { value: 'en_cours', label: 'En cours' },
            { value: 'livree', label: 'Livrées' },
            { value: 'annulee', label: 'Annulées' },
          ]}
        >
          <ResourceView resource={ventes}>
            {() => (
              <>
                <p role="status" className="mb-3 text-sm text-slate-600">
                  {lignes.length} résultat{lignes.length > 1 ? 's' : ''}
                </p>
                <DataTable
                  label="Livraisons"
                  rows={lignes}
                  columns={colonnes}
                  rowKey={(vente) => vente.id}
                  initialSort={{ key: 'date', descending: true }}
                  minWidth="min-w-[70rem]"
                  empty={
                    <EmptyState
                      icon={SearchX}
                      title="Aucune livraison trouvée"
                      action={
                        <Button
                          variant="secondary"
                          onClick={() => {
                            setRecherche('')
                            setStatut('tous')
                          }}
                        >
                          Tout afficher
                        </Button>
                      }
                    >
                      Modifiez la recherche ou le statut choisi.
                    </EmptyState>
                  }
                />
              </>
            )}
          </ResourceView>
        </Tabs>
      </Card>
      {aAssigner ? (
        <AssignerModal
          livraison={aAssigner}
          onClose={() => setAAssigner(null)}
          onAssigned={({ message, avertissement }) => {
            setAAssigner(null)
            toast(message)
            if (avertissement) toast(avertissement, 'info')
            void ventes.reload()
          }}
        />
      ) : null}
      {annulation.cible ? (
        <ConfirmDialog
          title={`Annuler la livraison #${annulation.cible.id} ?`}
          message="Les boissons retournent dans le stock du dépôt et la livraison disparaît de la tournée de l’agent."
          confirmLabel="Annuler la livraison"
          cancelLabel="Garder la livraison"
          busy={annulation.busy}
          error={annulation.erreur}
          onConfirm={() => {
            void annulation.confirmer()
          }}
          onCancel={() => annulation.choisir(null)}
        />
      ) : null}
    </>
  )
}

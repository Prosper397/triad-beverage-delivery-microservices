import { ReceiptText, SearchX, UserCheck, Users } from 'lucide-react'
import { useMemo, useState } from 'react'

import { managerApiRoutes } from '@/api'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { SearchInput } from '@/components/ui/Field'
import { NonRenseigne } from '@/components/ui/NonRenseigne'
import { ResourceView } from '@/components/ui/ResourceView'
import { StatCard } from '@/components/ui/StatCard'
import { useApiResource } from '@/hooks/useApiResource'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import type { ClientGestion } from '@/types'
import { formatDate, formatDateTime, formatFcfa } from '@/utils/format'

import { PageHeader } from '../components/PageHeader'
import { useManagerEvents } from '../managerContext'

const COLONNES: ReadonlyArray<Column<ClientGestion>> = [
  {
    key: 'nom',
    header: 'Client',
    sortValue: (client) => client.nom,
    render: (client) => <span className="font-semibold text-slate-900">{client.nom}</span>,
  },
  { key: 'telephone', header: 'Téléphone', render: (client) => client.telephone },
  {
    key: 'commandes',
    header: 'Commandes',
    align: 'right',
    sortValue: (client) => client.nb_commandes,
    render: (client) => client.nb_commandes,
  },
  {
    key: 'ca',
    header: 'Montant livré',
    align: 'right',
    sortValue: (client) => client.chiffre_affaires,
    render: (client) => (
      <span className="font-semibold text-slate-900">{formatFcfa(client.chiffre_affaires)}</span>
    ),
  },
  {
    key: 'inscription',
    header: 'Inscrit le',
    sortValue: (client) => client.cree_le,
    render: (client) => formatDate(client.cree_le),
  },
  {
    key: 'derniere',
    header: 'Dernière commande',
    sortValue: (client) => client.derniere_commande,
    render: (client) =>
      client.derniere_commande ? (
        formatDateTime(client.derniere_commande)
      ) : (
        <NonRenseigne raison="Ce client n’a pas encore commandé">Aucune</NonRenseigne>
      ),
  },
]

export function ClientsPage() {
  const clients = useApiResource(managerApiRoutes.clients)
  const [recherche, setRecherche] = useState('')
  const rechercheStable = useDebouncedValue(recherche)
  useManagerEvents(() => {
    void clients.reload()
  })

  const lignes = useMemo(() => {
    const terme = rechercheStable.trim().toLowerCase()
    return (clients.data ?? []).filter((client) =>
      [client.nom, client.telephone].some((valeur) => valeur.toLowerCase().includes(terme)),
    )
  }, [clients.data, rechercheStable])

  const somme = (valeur: (client: ClientGestion) => number) =>
    clients.data ? String(clients.data.reduce((total, client) => total + valeur(client), 0)) : null

  return (
    <>
      <PageHeader
        surtitre="Clientèle"
        title="Clients"
        subtitle="Comptes clients et commandes, depuis l’ouverture"
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard label="Clients" teinte="clients" value={somme(() => 1)} icon={Users} />
        <StatCard
          label="Clients ayant commandé"
          teinte="clients"
          value={somme((client) => (client.nb_commandes > 0 ? 1 : 0))}
          icon={UserCheck}
        />
        <StatCard
          label="Commandes"
          teinte="livraisons"
          value={somme((client) => client.nb_commandes)}
          icon={ReceiptText}
        />
      </div>
      <Card>
        <SearchInput
          value={recherche}
          onChange={setRecherche}
          label="Rechercher par nom ou téléphone"
          className="mb-4"
        />
        <ResourceView resource={clients}>
          {() => (
            <DataTable
              label="Clients"
              rows={lignes}
              columns={COLONNES}
              rowKey={(client) => client.id}
              initialSort={{ key: 'derniere', descending: true }}
              minWidth="min-w-[50rem]"
              empty={
                <EmptyState
                  icon={SearchX}
                  title="Aucun client trouvé"
                  action={
                    <Button variant="secondary" onClick={() => setRecherche('')}>
                      Tout afficher
                    </Button>
                  }
                >
                  Modifiez la recherche.
                </EmptyState>
              }
            />
          )}
        </ResourceView>
      </Card>
    </>
  )
}

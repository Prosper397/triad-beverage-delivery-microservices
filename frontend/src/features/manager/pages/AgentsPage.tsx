import { Bike, PackageCheck, Truck } from 'lucide-react'

import { managerApiRoutes } from '@/api'
import { Avatar } from '@/components/ui/Avatar'
import { Card } from '@/components/ui/Card'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { NonRenseigne } from '@/components/ui/NonRenseigne'
import { ResourceView } from '@/components/ui/ResourceView'
import { StatCard } from '@/components/ui/StatCard'
import { useApiResource } from '@/hooks/useApiResource'
import type { AgentGestion } from '@/types'
import { formatDateTime, formatFcfa } from '@/utils/format'

import { PageHeader } from '../components/PageHeader'
import { useManagerEvents } from '../managerContext'

const COLONNES: ReadonlyArray<Column<AgentGestion>> = [
  {
    key: 'nom',
    header: 'Agent',
    sortValue: (agent) => agent.nom,
    render: (agent) => (
      <span className="flex items-center gap-3 font-semibold text-slate-900">
        <Avatar nom={agent.nom} />
        {agent.nom}
      </span>
    ),
  },
  { key: 'telephone', header: 'Téléphone', render: (agent) => agent.telephone },
  {
    key: 'livrees',
    header: 'Livrées',
    align: 'right',
    sortValue: (agent) => agent.ventes_livrees,
    render: (agent) => agent.ventes_livrees,
  },
  {
    key: 'encours',
    header: 'En cours',
    align: 'right',
    sortValue: (agent) => agent.livraisons_en_cours,
    render: (agent) => agent.livraisons_en_cours,
  },
  {
    key: 'ca',
    header: 'Montant livré',
    align: 'right',
    sortValue: (agent) => agent.chiffre_affaires,
    render: (agent) => (
      <span className="font-semibold text-slate-900">{formatFcfa(agent.chiffre_affaires)}</span>
    ),
  },
  {
    key: 'derniere',
    header: 'Dernière livraison',
    sortValue: (agent) => agent.derniere_livraison,
    render: (agent) =>
      agent.derniere_livraison ? (
        formatDateTime(agent.derniere_livraison)
      ) : (
        <NonRenseigne raison="Cet agent n’a pas encore terminé de livraison">Aucune</NonRenseigne>
      ),
  },
]

export function AgentsPage() {
  const agents = useApiResource(managerApiRoutes.agents)
  useManagerEvents(() => {
    void agents.reload()
  })

  const somme = (valeur: (agent: AgentGestion) => number) =>
    agents.data ? String(agents.data.reduce((total, agent) => total + valeur(agent), 0)) : null

  return (
    <>
      <PageHeader
        surtitre="Équipe"
        title="Agents"
        subtitle="Performance de l’équipe, depuis l’ouverture"
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard label="Agents" teinte="agents" value={somme(() => 1)} icon={Bike} />
        <StatCard
          label="Livraisons terminées"
          teinte="livraisons"
          value={somme((agent) => agent.ventes_livrees)}
          icon={PackageCheck}
        />
        <StatCard
          label="Livraisons en cours"
          teinte="livraisons"
          value={somme((agent) => agent.livraisons_en_cours)}
          icon={Truck}
        />
      </div>
      <Card>
        <ResourceView resource={agents}>
          {(liste) => (
            <DataTable
              label="Agents"
              rows={liste}
              columns={COLONNES}
              rowKey={(agent) => agent.id}
              initialSort={{ key: 'ca', descending: true }}
              empty={<EmptyState icon={Bike} title="Aucun agent enregistré" />}
            />
          )}
        </ResourceView>
      </Card>
    </>
  )
}

import { Banknote, Bike, Trophy, Truck, Users } from 'lucide-react'

import { Montant } from '@/components/ui/Montant'
import { ResourceView } from '@/components/ui/ResourceView'
import { SkeletonGroup, SkeletonStat } from '@/components/ui/Skeleton'
import { StatCard } from '@/components/ui/StatCard'
import { useAnnonceGroupee } from '@/hooks/useAnnonceGroupee'
import type { ApiResource } from '@/hooks/useApiResource'
import type { DashboardSummary } from '@/types'
import { formatFcfa } from '@/utils/format'

const GRILLE = 'grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4'

function formatEvolution(value: number | null): string {
  if (value === null) return 'Première semaine d’activité'
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} % sur la semaine précédente`
}

function resumer(data: DashboardSummary): string {
  return `Indicateurs mis à jour. Chiffre d’affaires sur 7 jours : ${formatFcfa(data.chiffre_affaires_7j)}. Livraisons sur 7 jours : ${data.livraisons_7j}. En cours : ${data.livraisons_en_cours}.`
}

export function KpiCards({ summary }: { summary: ApiResource<DashboardSummary> }) {
  const annonce = useAnnonceGroupee(summary.data ? resumer(summary.data) : null)
  return (
    <>
      <p aria-live="polite" className="sr-only">
        {annonce}
      </p>
      <ResourceView
        resource={summary}
        skeleton={
          <SkeletonGroup label="Chargement des indicateurs" className={GRILLE}>
            <SkeletonStat className="col-span-2" />
            <SkeletonStat />
            <SkeletonStat />
            <SkeletonStat className="col-span-2" />
            <SkeletonStat />
            <SkeletonStat />
          </SkeletonGroup>
        }
      >
        {(data) => (
          <div className={GRILLE}>
            <div className="col-span-2 *:h-full">
              <StatCard
                highlight
                label="Chiffre d’affaires sur 7 jours"
                teinte="argent"
                value={<Montant valeur={data.chiffre_affaires_7j} />}
                hint={`${formatEvolution(data.evolution_7j_pct)} · ${formatFcfa(data.chiffre_affaires_jour)} aujourd’hui`}
                icon={Banknote}
              />
            </div>
            <StatCard
              label="Livraisons sur 7 jours"
              teinte="livraisons"
              value={String(data.livraisons_7j)}
              hint={`${data.livraisons_jour} aujourd’hui`}
              icon={Truck}
            />
            <StatCard
              label="En cours"
              teinte="livraisons"
              value={String(data.livraisons_en_cours)}
              hint="Livraisons prises en charge"
              icon={Bike}
            />
            <div className="col-span-2 *:h-full">
              <StatCard
                label="Meilleur agent"
                teinte="agents"
                value={data.meilleur_agent?.nom ?? 'Aucun pour l’instant'}
                hint={
                  data.meilleur_agent
                    ? `${data.meilleur_agent.livraisons} livraisons · ${formatFcfa(data.meilleur_agent.chiffre_affaires)}`
                    : 'Aucune vente livrée sur la période'
                }
                icon={Trophy}
              />
            </div>
            <StatCard
              label="Agents"
              teinte="agents"
              value={String(data.nombre_agents)}
              hint="Comptes enregistrés"
              icon={Bike}
            />
            <StatCard
              label="Clients"
              teinte="clients"
              value={String(data.nombre_clients)}
              hint="Comptes enregistrés"
              icon={Users}
            />
          </div>
        )}
      </ResourceView>
    </>
  )
}

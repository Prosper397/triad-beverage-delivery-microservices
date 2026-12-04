import type { DashboardSummary } from '../../api/manager'
import { formatFcfa } from '../../utils/format'
import { SectionError, Skeleton } from './DashboardStates'

interface KpiCardsProps {
  summary: DashboardSummary | null
  loading: boolean
  error: string | null
  onRetry: () => void
}

const CARD_CLASSES =
  'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm'

const EMPTY_SUMMARY: DashboardSummary = {
  chiffre_affaires_jour: 0,
  chiffre_affaires_7j: 0,
  evolution_7j_pct: null,
  livraisons_jour: 0,
  livraisons_7j: 0,
  livraisons_en_cours: 0,
  meilleur_agent: null,
  nombre_agents: 0,
  nombre_clients: 0,
}

function formatEvolution(value: number | null): string {
  if (value === null) return 'Première semaine d’activité'
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} % sur la semaine précédente`
}

export function KpiCards({
  summary,
  loading,
  error,
  onRetry,
}: KpiCardsProps) {
  if (error && !summary) {
    return <SectionError message={error} onRetry={onRetry} />
  }

  if (loading && !summary) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {[0, 1, 2, 3, 4].map((index) => (
          <div key={index} className={CARD_CLASSES}>
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-28" />
            <Skeleton className="mt-2 h-3 w-20" />
          </div>
        ))}
      </div>
    )
  }

  const data = summary ?? EMPTY_SUMMARY
  const meilleur = data.meilleur_agent

  const cards = [
    {
      label: 'Chiffre d’affaires, 7 jours',
      value: formatFcfa(data.chiffre_affaires_7j),
      hint: formatEvolution(data.evolution_7j_pct),
    },
    {
      label: 'Livraisons, 7 jours',
      value: String(data.livraisons_7j),
      hint: `dont ${data.livraisons_en_cours} en cours actuellement`,
    },
    {
      label: 'Meilleur agent',
      value: meilleur?.nom ?? '—',
      hint: meilleur
        ? `${meilleur.livraisons} livraisons · ${formatFcfa(meilleur.chiffre_affaires)}`
        : 'Aucune vente livrée sur la période',
    },
    {
      label: 'Agents',
      value: String(data.nombre_agents),
      hint: 'Comptes agent enregistrés',
    },
    {
      label: 'Clients',
      value: String(data.nombre_clients),
      hint: 'Comptes client enregistrés',
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {cards.map((card) => (
        <div key={card.label} className={CARD_CLASSES}>
          <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
            {card.label}
          </p>
          <p className="mt-2 truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {card.value}
          </p>
          <p className="mt-1 text-[10px] text-slate-400 sm:text-[11px]">
            {card.hint}
          </p>
        </div>
      ))}
    </div>
  )
}

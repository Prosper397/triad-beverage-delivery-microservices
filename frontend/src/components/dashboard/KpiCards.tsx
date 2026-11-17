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
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className={CARD_CLASSES}>
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-28" />
            <Skeleton className="mt-2 h-3 w-20" />
          </div>
        ))}
      </div>
    )
  }

  const data = summary ?? {
    chiffre_affaires_jour: 0,
    livraisons_jour: 0,
    nombre_agents: 0,
    nombre_clients: 0,
  }

  const cards = [
    {
      label: 'Chiffre d’affaires du jour',
      value: formatFcfa(data.chiffre_affaires_jour),
      hint: 'Livraisons livrées aujourd’hui',
    },
    {
      label: 'Livraisons du jour',
      value: String(data.livraisons_jour),
      hint: 'Tous statuts confondus',
    },
    {
      label: 'Agents',
      value: String(data.nombre_agents),
      hint: 'Comptes agent actifs',
    },
    {
      label: 'Clients',
      value: String(data.nombre_clients),
      hint: 'Comptes client enregistrés',
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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

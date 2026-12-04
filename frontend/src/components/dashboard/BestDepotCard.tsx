import type { ProfitableDepot } from '../../api/manager'
import { formatFcfa } from '../../utils/format'
import { EmptyHint, SectionError, Skeleton } from './DashboardStates'

interface BestDepotCardProps {
  depot: ProfitableDepot | null
  loading: boolean
  error: string | null
  onRetry: () => void
}

export function BestDepotCard({
  depot,
  loading,
  error,
  onRetry,
}: BestDepotCardProps) {
  if (error && !depot) {
    return <SectionError message={error} onRetry={onRetry} />
  }

  return (
    <section className="rounded-2xl border border-l-4 border-slate-200 border-l-accent-500 bg-white p-4 shadow-sm">
      {loading && !depot ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      ) : !depot ? (
        <EmptyHint>
          Aucun point de dépôt rentable : aucune livraison livrée pour le moment.
        </EmptyHint>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500">
              Point de dépôt le plus rentable
            </p>
            <h2 className="mt-1 truncate text-lg font-bold text-slate-900">
              {depot.nom}
            </h2>
            <p className="mt-0.5 truncate text-[11px] text-slate-400">
              {depot.adresse ?? 'Adresse non renseignée'} ·{' '}
              {depot.nb_livraisons} livraison
              {depot.nb_livraisons > 1 ? 's' : ''}
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold tracking-tight text-slate-900">
              {formatFcfa(depot.chiffre_affaires)}
            </p>
            <p className="text-[11px] text-slate-400">montant perçu</p>
          </div>
        </div>
      )}
    </section>
  )
}

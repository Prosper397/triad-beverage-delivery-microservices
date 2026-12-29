import { RotateCw } from 'lucide-react'
import { lazy, Suspense, useCallback, useState } from 'react'

import { managerApiRoutes } from '@/api'
import { ErreurSection } from '@/components/erreurs/ErreurSection'
import { Button } from '@/components/ui/Button'
import { useApiResource } from '@/hooks/useApiResource'
import { usePeriodicRefresh } from '@/hooks/usePeriodicRefresh'
import { formatLongDate } from '@/utils/format'

import { BestDepotCard } from '../components/BestDepotCard'
import { ChartCardSkeleton } from '../components/ChartCardSkeleton'
import { KpiCards } from '../components/KpiCards'
import { PageHeader } from '../components/PageHeader'
import { RecentSalesTable } from '../components/RecentSalesTable'
import { useManagerContext, useManagerEvents } from '../managerContext'

// Recharts arrive après les indicateurs, qui s'affichent sans l'attendre.
const SalesChartCard = lazy(async () => ({
  default: (await import('../components/SalesChartCard')).SalesChartCard,
}))
const BoissonsChartCard = lazy(async () => ({
  default: (await import('../components/BoissonsChartCard')).BoissonsChartCard,
}))

const REFRESH_INTERVAL_MS = 30_000

export function ManagerHomePage() {
  const summary = useApiResource(managerApiRoutes.summary)
  const sales7d = useApiResource(managerApiRoutes.salesLast7Days)
  const drinks = useApiResource(managerApiRoutes.beverageSplit)
  const produits = useApiResource(managerApiRoutes.produits)
  const depots = useApiResource(managerApiRoutes.profitableDepots)
  const { profil, ventes: sales } = useManagerContext()
  const [aujourdhui] = useState(() => formatLongDate())
  const [refreshing, setRefreshing] = useState(false)

  const { reload: reloadSummary } = summary
  const { reload: reloadSales7d } = sales7d
  const { reload: reloadDrinks } = drinks
  const { reload: reloadDepots } = depots
  const { reload: reloadSales } = sales

  const reloadIndicateurs = useCallback(
    () => Promise.all([reloadSummary(), reloadSales7d(), reloadDrinks(), reloadDepots()]),
    [reloadSummary, reloadSales7d, reloadDrinks, reloadDepots],
  )
  const reloadAll = useCallback(
    () => Promise.all([reloadIndicateurs(), reloadSales()]),
    [reloadIndicateurs, reloadSales],
  )

  // Le cadre recharge déjà les ventes à chaque événement.
  useManagerEvents(() => {
    void reloadIndicateurs()
  })
  // Filet de sécurité si la connexion temps réel est coupée.
  usePeriodicRefresh(() => {
    void reloadAll()
  }, REFRESH_INTERVAL_MS)

  return (
    <>
      <PageHeader
        surtitre="Vue d’ensemble"
        title="Tableau de bord"
        heading={profil.data ? `Bonjour, ${profil.data.nom}` : 'Bonjour'}
        subtitle={`Voici l’activité du ${aujourdhui}.`}
        actions={
          <Button
            variant="secondary"
            icon={RotateCw}
            loading={refreshing}
            onClick={() => {
              setRefreshing(true)
              void reloadAll().finally(() => setRefreshing(false))
            }}
          >
            Actualiser
          </Button>
        }
      />
      <div className="space-y-6">
        <ErreurSection nom="Indicateurs" cle={summary.data}>
          <KpiCards summary={summary} />
        </ErreurSection>
        <div className="grid gap-6 xl:grid-cols-5">
          <div className="min-w-0 xl:col-span-3">
            <ErreurSection nom="Ventes des 7 derniers jours" cle={sales7d.data}>
              <Suspense fallback={<ChartCardSkeleton />}>
                <SalesChartCard sales={sales7d} />
              </Suspense>
            </ErreurSection>
          </div>
          <div className="min-w-0 xl:col-span-2">
            <ErreurSection nom="Boissons les plus vendues" cle={drinks.data}>
              <Suspense fallback={<ChartCardSkeleton horizontal />}>
                <BoissonsChartCard drinks={drinks} produits={produits} />
              </Suspense>
            </ErreurSection>
          </div>
        </div>
        <ErreurSection nom="Meilleur dépôt" cle={depots.data}>
          <BestDepotCard depots={depots} />
        </ErreurSection>
        <ErreurSection nom="Dernières livraisons" cle={sales.data}>
          <RecentSalesTable sales={sales} />
        </ErreurSection>
      </div>
    </>
  )
}

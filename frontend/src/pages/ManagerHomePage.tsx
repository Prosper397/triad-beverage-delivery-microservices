import { RotateCw } from 'lucide-react'
import { useCallback, useState } from 'react'

import { managerApiRoutes } from '../api/manager'
import { BestDepotCard } from '../components/manager/BestDepotCard'
import { BoissonsChartCard } from '../components/manager/BoissonsChartCard'
import { KpiCards } from '../components/manager/KpiCards'
import { useManagerContext, useManagerEvents } from '../components/manager/managerContext'
import { PageHeader } from '../components/manager/PageHeader'
import { RecentSalesTable } from '../components/manager/RecentSalesTable'
import { SalesChartCard } from '../components/manager/SalesChartCard'
import { Button } from '../components/ui/Button'
import { useApiResource } from '../hooks/useApiResource'
import { usePeriodicRefresh } from '../hooks/usePeriodicRefresh'
import { formatLongDate } from '../utils/format'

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
      <div className="space-y-4 sm:space-y-6">
        <KpiCards summary={summary} />
        <div className="grid gap-4 sm:gap-6 xl:grid-cols-5">
          <div className="min-w-0 xl:col-span-3">
            <SalesChartCard sales={sales7d} />
          </div>
          <div className="min-w-0 xl:col-span-2">
            <BoissonsChartCard drinks={drinks} produits={produits} />
          </div>
        </div>
        <BestDepotCard depots={depots} />
        <RecentSalesTable sales={sales} />
      </div>
    </>
  )
}

import { useCallback, useState } from 'react'

import { managerApiRoutes } from '../api/manager'
import { useAuth } from '../auth/useAuth'
import { BestDepotCard } from '../components/dashboard/BestDepotCard'
import { BeverageDonutCard } from '../components/dashboard/BeverageDonutCard'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import { KpiCards } from '../components/dashboard/KpiCards'
import { RecentSalesTable } from '../components/dashboard/RecentSalesTable'
import { SalesChartCard } from '../components/dashboard/SalesChartCard'
import { SocketBadge } from '../components/dashboard/SocketBadge'
import { useManagerDashboardSocket } from '../hooks/useManagerDashboardSocket'
import { usePeriodicRefresh } from '../hooks/usePeriodicRefresh'
import { useManagerResource } from '../hooks/useManagerResource'

const REFRESH_INTERVAL_MS = 30_000

export function ManagerHomePage() {
  const { token } = useAuth()

  const summary = useManagerResource(managerApiRoutes.summary)
  const sales7d = useManagerResource(managerApiRoutes.salesLast7Days)
  const drinks = useManagerResource(managerApiRoutes.beverageSplit)
  const depots = useManagerResource(managerApiRoutes.profitableDepots)
  const sales = useManagerResource(managerApiRoutes.sales)

  const { reload: reloadSummary } = summary
  const { reload: reloadSales7d } = sales7d
  const { reload: reloadDrinks } = drinks
  const { reload: reloadDepots } = depots
  const { reload: reloadSales } = sales

  const [refreshing, setRefreshing] = useState(false)

  const reloadAll = useCallback(() => {
    void reloadSummary()
    void reloadSales7d()
    void reloadDrinks()
    void reloadDepots()
    void reloadSales()
  }, [reloadSummary, reloadSales7d, reloadDrinks, reloadDepots, reloadSales])

  const { status: socketStatus, hasBusinessEvent } = useManagerDashboardSocket(
    token,
    (message) => {
      // Le backend envoie « connected » à l'ouverture ; toute autre trame
      // (vente créée, livraison mise à jour) déclenche un rafraîchissement.
      if (message.type === 'connected') return
      reloadAll()
    },
  )

  usePeriodicRefresh(reloadAll, REFRESH_INTERVAL_MS)

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await Promise.all([
        reloadSummary(),
        reloadSales7d(),
        reloadDrinks(),
        reloadDepots(),
        reloadSales(),
      ])
    } finally {
      setRefreshing(false)
    }
  }, [reloadSummary, reloadSales7d, reloadDrinks, reloadDepots, reloadSales])

  return (
    <DashboardShell
      title="Vue d’ensemble"
      subtitle="Indicateurs clés, ventes et activité des agents"
      actions={
        <>
          <SocketBadge status={socketStatus} hasBusinessEvent={hasBusinessEvent} />
          <button
            type="button"
            onClick={() => {
              void handleRefresh()
            }}
            disabled={refreshing}
            aria-label="Actualiser les données"
            className="grid h-8 w-8 place-items-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-100 disabled:opacity-60"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 4v6h6M20 20v-6h-6M20 9A8 8 0 0 0 6.6 5.6L4 8m16 8-2.6 2.4A8 8 0 0 1 4 15"
              />
            </svg>
          </button>
        </>
      }
    >
      <div className="mx-auto max-w-6xl space-y-4">
        <KpiCards
          summary={summary.data}
          loading={summary.loading}
          error={summary.error}
          onRetry={() => {
            void reloadSummary()
          }}
        />

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SalesChartCard
              data={sales7d.data}
              loading={sales7d.loading}
              error={sales7d.error}
              onRetry={() => {
                void reloadSales7d()
              }}
            />
          </div>
          <BeverageDonutCard
            data={drinks.data}
            loading={drinks.loading}
            error={drinks.error}
            onRetry={() => {
              void reloadDrinks()
            }}
          />
        </div>

        <BestDepotCard
          depot={depots.data?.[0] ?? null}
          loading={depots.loading}
          error={depots.error}
          onRetry={() => {
            void reloadDepots()
          }}
        />

        <RecentSalesTable
          sales={sales.data}
          loading={sales.loading}
          error={sales.error}
          onRetry={() => {
            void reloadSales()
          }}
        />
      </div>
    </DashboardShell>
  )
}

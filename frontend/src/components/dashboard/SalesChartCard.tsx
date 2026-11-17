import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { DailySales } from '../../api/manager'
import {
  formatCompactFcfa,
  formatFcfa,
  formatWeekday,
} from '../../utils/format'
import { EmptyHint, SectionError, Skeleton } from './DashboardStates'

interface SalesChartCardProps {
  data: DailySales[] | null
  loading: boolean
  error: string | null
  onRetry: () => void
}

interface ChartPoint {
  key: string
  label: string
  chiffre_affaires: number
}

function buildSevenDaySeries(data: DailySales[]): ChartPoint[] {
  const byDay = new Map<string, number>()
  for (const item of data) {
    byDay.set(item.jour, item.chiffre_affaires)
  }

  const now = new Date()
  const points: ChartPoint[] = []

  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset),
    )
    const key = day.toISOString().slice(0, 10)
    points.push({
      key,
      label: formatWeekday(key),
      chiffre_affaires: byDay.get(key) ?? 0,
    })
  }

  return points
}

export function SalesChartCard({
  data,
  loading,
  error,
  onRetry,
}: SalesChartCardProps) {
  const series = buildSevenDaySeries(data ?? [])
  const total = series.reduce((sum, point) => sum + point.chiffre_affaires, 0)

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Ventes par jour
          </h2>
          <p className="text-[11px] text-slate-400">
            7 derniers jours · {formatFcfa(total)}
          </p>
        </div>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-semibold text-brand-700">
          FCFA
        </span>
      </div>

      {error && !data ? (
        <div className="mt-4">
          <SectionError message={error} onRetry={onRetry} />
        </div>
      ) : loading && !data ? (
        <div className="mt-5 space-y-3">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-3 w-full" />
        </div>
      ) : (
        <>
          <div className="mt-4 h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={series}
                margin={{ top: 8, right: 4, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  tickFormatter={(value) => formatCompactFcfa(Number(value))}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: '#e2e8f0',
                    fontSize: 12,
                  }}
                  formatter={(value) => formatFcfa(Number(value))}
                  labelFormatter={(label) => `Jour : ${String(label)}`}
                />
                <Bar
                  dataKey="chiffre_affaires"
                  name="Chiffre d’affaires"
                  fill="#145c45"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {total === 0 ? (
            <EmptyHint>
              Aucune vente livrée sur les 7 derniers jours.
            </EmptyHint>
          ) : null}
        </>
      )}
    </section>
  )
}

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

import type { BeverageSplit } from '../../api/manager'
import { EmptyHint, SectionError, Skeleton } from './DashboardStates'

interface BeverageDonutCardProps {
  data: BeverageSplit[] | null
  loading: boolean
  error: string | null
  onRetry: () => void
}

const COLORS = [
  '#145c45',
  '#f28c28',
  '#1d7a5c',
  '#f7a64b',
  '#0f4735',
  '#d97706',
]

export function BeverageDonutCard({
  data,
  loading,
  error,
  onRetry,
}: BeverageDonutCardProps) {
  const slices = (data ?? []).filter((item) => item.quantite > 0)
  const total = slices.reduce((sum, item) => sum + item.quantite, 0)

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">
        Répartition des ventes
      </h2>
      <p className="text-[11px] text-slate-400">Quantités livrées par boisson</p>

      {error && !data ? (
        <div className="mt-4">
          <SectionError message={error} onRetry={onRetry} />
        </div>
      ) : loading && !data ? (
        <div className="mt-5 flex flex-col items-center gap-4">
          <Skeleton className="h-36 w-36 rounded-full" />
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      ) : total === 0 ? (
        <EmptyHint>Aucune boisson vendue pour l’instant.</EmptyHint>
      ) : (
        <>
          <div className="relative mt-2 h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="quantite"
                  nameKey="produit"
                  innerRadius={52}
                  outerRadius={72}
                  paddingAngle={2}
                  stroke="none"
                >
                  {slices.map((entry, index) => (
                    <Cell
                      key={entry.produit}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: '#e2e8f0',
                    fontSize: 12,
                  }}
                  formatter={(value) => `${Number(value)} unités`}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-bold text-slate-900">{total}</span>
              <span className="text-[10px] text-slate-400">unités</span>
            </div>
          </div>

          <ul className="mt-2 space-y-2">
            {slices.map((item, index) => {
              const percent = Math.round((item.quantite / total) * 100)
              return (
                <li
                  key={item.produit}
                  className="flex items-center gap-2 text-xs text-slate-600"
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span className="min-w-0 flex-1 truncate">{item.produit}</span>
                  <span className="font-semibold text-slate-800">
                    {item.quantite}
                  </span>
                  <span className="w-9 text-right text-[10px] text-slate-400">
                    {percent} %
                  </span>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

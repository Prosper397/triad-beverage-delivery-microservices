import { ChartColumn } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { DailySales } from '../../api/manager'
import { useAnimationUnique } from '../../hooks/useAnimationUnique'
import type { ApiResource } from '../../hooks/useApiResource'
import { formatCompactFcfa, formatFcfa, formatWeekday } from '../../utils/format'
import { ResourceView } from '../ResourceView'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { Skeleton } from '../ui/Skeleton'
import { COULEUR_GRILLE, COULEUR_REPERE, COULEUR_SERIE, INFOBULLE, TICK } from './chartStyle'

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

function meilleurJour(series: ChartPoint[]): ChartPoint {
  return series.reduce((max, point) =>
    point.chiffre_affaires > max.chiffre_affaires ? point : max,
  )
}

export function SalesChartCard({ sales }: { sales: ApiResource<DailySales[]> }) {
  const animation = useAnimationUnique()
  return (
    <Card className="h-full">
      <CardHeader
        icon={ChartColumn}
        title="Ventes des 7 derniers jours"
        subtitle="Chiffre d’affaires par jour, en FCFA"
      />
      <div className="mt-5">
        <ResourceView resource={sales} skeleton={<Skeleton className="h-72 w-full" />}>
          {(data) => {
            const series = buildSevenDaySeries(data)
            if (series.every((point) => point.chiffre_affaires === 0)) {
              return (
                <EmptyState icon={ChartColumn} title="Aucune vente livrée">
                  Aucune livraison livrée sur les 7 derniers jours.
                </EmptyState>
              )
            }
            const meilleur = meilleurJour(series)
            return (
              <>
                <div aria-hidden="true" className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      accessibilityLayer={false}
                      data={series}
                      margin={{ top: 8, right: 0, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid vertical={false} stroke={COULEUR_GRILLE} />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} tick={TICK} />
                      <YAxis
                        width={48}
                        tickLine={false}
                        axisLine={false}
                        tick={TICK}
                        tickFormatter={(value) => formatCompactFcfa(Number(value))}
                      />
                      <Tooltip {...INFOBULLE} formatter={(value) => formatFcfa(Number(value))} />
                      <Bar
                        dataKey="chiffre_affaires"
                        name="Chiffre d’affaires"
                        {...animation}
                        fill={COULEUR_SERIE}
                        radius={[6, 6, 0, 0]}
                        maxBarSize={40}
                      >
                        {series.map((point) => (
                          <Cell
                            key={point.key}
                            fill={point === meilleur ? COULEUR_REPERE : COULEUR_SERIE}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-3 text-sm text-slate-600">
                  Chaque barre montre l’argent encaissé dans la journée. Meilleur jour{' '}
                  <span
                    aria-hidden="true"
                    className="inline-block size-3 rounded-sm align-middle"
                    style={{ backgroundColor: COULEUR_REPERE }}
                  />{' '}
                  :{' '}
                  <strong className="text-slate-900">
                    {meilleur.label} ({formatFcfa(meilleur.chiffre_affaires)})
                  </strong>
                  .
                </p>
                <ul className="sr-only">
                  {series.map((point) => (
                    <li key={point.key}>
                      {point.label} : {formatFcfa(point.chiffre_affaires)}
                    </li>
                  ))}
                </ul>
              </>
            )
          }}
        </ResourceView>
      </div>
    </Card>
  )
}

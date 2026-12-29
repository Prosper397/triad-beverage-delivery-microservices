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

import { Card, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ResourceView } from '@/components/ui/ResourceView'
import { Skeleton } from '@/components/ui/Skeleton'
import type { ApiResource } from '@/hooks/useApiResource'
import type { DailySales } from '@/types'
import { formatCompactFcfa, formatFcfa } from '@/utils/format'

import { useAnimationUnique } from '../hooks/useAnimationUnique'
import { meilleurJour, septDerniersJours } from '../statistiques'
import { COULEUR_GRILLE, COULEUR_REPERE, COULEUR_SERIE, INFOBULLE, TICK } from './chartStyle'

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
            const series = septDerniersJours(data)
            const meilleur = meilleurJour(series)
            if (!meilleur) {
              return (
                <EmptyState icon={ChartColumn} title="Aucune vente livrée">
                  Aucune livraison livrée sur les 7 derniers jours.
                </EmptyState>
              )
            }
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

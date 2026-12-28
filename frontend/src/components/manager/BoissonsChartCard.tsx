import { Wine } from 'lucide-react'
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import type { BeverageSplit } from '../../api/manager'
import type { ApiResource } from '../../hooks/useApiResource'
import { ResourceView } from '../ResourceView'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { Skeleton } from '../ui/Skeleton'
import { COULEUR_SERIE, INFOBULLE, TICK } from './chartStyle'

const MAX_BARRES = 7

/** Classement des boissons ; au-delà de la limite, le reste est regroupé. */
function classer(data: BeverageSplit[]): BeverageSplit[] {
  const triees = data
    .filter((item) => item.quantite > 0)
    .sort((a, b) => b.quantite - a.quantite)
  if (triees.length <= MAX_BARRES) return triees
  const reste = triees.slice(MAX_BARRES - 1)
  return [
    ...triees.slice(0, MAX_BARRES - 1),
    {
      produit: `Autres (${reste.length})`,
      quantite: reste.reduce((somme, item) => somme + item.quantite, 0),
    },
  ]
}

export function BoissonsChartCard({ drinks }: { drinks: ApiResource<BeverageSplit[]> }) {
  return (
    <Card className="h-full">
      <CardHeader icon={Wine} title="Boissons les plus vendues" subtitle="Nombre de boissons livrées" />
      <div className="mt-5">
        <ResourceView resource={drinks} skeleton={<Skeleton className="h-72 w-full" />}>
          {(data) => {
            const barres = classer(data)
            if (barres.length === 0) {
              return <EmptyState icon={Wine} title="Aucune boisson vendue pour l’instant" />
            }
            return (
              <>
                <div
                  aria-hidden="true"
                  className="w-full"
                  style={{ height: Math.max(120, barres.length * 41) }}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      accessibilityLayer={false}
                      layout="vertical"
                      data={barres}
                      margin={{ top: 0, right: 40, left: 0, bottom: 0 }}
                    >
                      <XAxis type="number" hide />
                      <YAxis
                        type="category"
                        dataKey="produit"
                        width={124}
                        tickLine={false}
                        axisLine={false}
                        tick={TICK}
                      />
                      <Tooltip {...INFOBULLE} formatter={(value) => `${Number(value)} boissons`} />
                      <Bar
                        dataKey="quantite"
                        name="Quantité"
                        isAnimationActive={false}
                        fill={COULEUR_SERIE}
                        radius={[0, 4, 4, 0]}
                        maxBarSize={18}
                      >
                        <LabelList
                          dataKey="quantite"
                          position="right"
                          fill="#0f172a"
                          fontSize={12}
                          fontWeight={600}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-3 text-sm text-slate-600">
                  La préférée des clients :{' '}
                  <strong className="text-slate-900">{barres[0].produit}</strong>.
                </p>
                <ul className="sr-only">
                  {barres.map((item) => (
                    <li key={item.produit}>
                      {item.produit} : {item.quantite} boissons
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

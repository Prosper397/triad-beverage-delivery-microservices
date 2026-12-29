import { Wine } from 'lucide-react'
import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Text,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { BeverageSplit, ProduitGestion } from '../../api/manager'
import { useAnimationUnique } from '../../hooks/useAnimationUnique'
import type { ApiResource } from '../../hooks/useApiResource'
import { libelleType, typesDuCatalogue } from '../../utils/catalogue'
import { ResourceView } from '../ResourceView'
import { TypeIcon } from '../TypeBoisson'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { Skeleton } from '../ui/Skeleton'
import { COULEUR_PISTE, couleurType, INFOBULLE, TICK } from './chartStyle'

const MAX_BARRES = 7
const LARGEUR_NOMS = 136
/** Au-delà, le nom passe sur deux lignes. */
const MAX_UNE_LIGNE = 16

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

interface NomBoissonProps {
  x?: number | string
  y?: number | string
  payload?: { value: string }
  types: Map<string, string>
}

/** Nom de la boisson, suivi de l'icône de son type au pied de la barre. */
function NomBoisson({ x = 0, y = 0, payload, types }: NomBoissonProps) {
  const nom = payload?.value ?? ''
  const type = types.get(nom)
  return (
    <g>
      <Text
        x={Number(x) - 20}
        y={Number(y)}
        width={nom.length > MAX_UNE_LIGNE ? LARGEUR_NOMS - 28 : undefined}
        textAnchor="end"
        verticalAnchor="middle"
        fill={TICK.fill}
        style={{ fontSize: TICK.fontSize }}
      >
        {nom}
      </Text>
      {type ? (
        <svg
          x={Number(x) - 14}
          y={Number(y) - 8}
          width={16}
          height={16}
          viewBox="0 0 24 24"
          color={couleurType(type)}
        >
          <TypeIcon type={type} className="" />
        </svg>
      ) : null}
    </g>
  )
}

interface BoissonsChartCardProps {
  drinks: ApiResource<BeverageSplit[]>
  /** Catalogue : donne le type, donc la teinte, de chaque boisson vendue. */
  produits: ApiResource<ProduitGestion[]>
}

export function BoissonsChartCard({ drinks, produits }: BoissonsChartCardProps) {
  const animation = useAnimationUnique()
  const types = useMemo(
    () => new Map((produits.data ?? []).map((produit) => [produit.nom, produit.type])),
    [produits.data],
  )
  // Le graphique attend le catalogue pour ne pas changer de couleur sous les yeux.
  // Si le catalogue échoue, il s'affiche quand même, en teinte neutre.
  const pret = produits.data !== null || produits.error !== null
  const ventes = pret ? drinks : { ...drinks, data: null }
  return (
    <Card className="h-full">
      <CardHeader icon={Wine} title="Boissons les plus vendues" subtitle="Nombre de boissons livrées" />
      <div className="mt-5">
        <ResourceView resource={ventes} skeleton={<Skeleton className="h-72 w-full" />}>
          {(data) => {
            const barres = classer(data)
            if (barres.length === 0) {
              return <EmptyState icon={Wine} title="Aucune boisson vendue pour l’instant" />
            }
            const typesVendus = typesDuCatalogue(
              barres.flatMap(({ produit }) => {
                const type = types.get(produit)
                return type ? [{ nom: produit, type }] : []
              }),
            )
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
                        width={LARGEUR_NOMS}
                        tickLine={false}
                        axisLine={false}
                        tick={(props) => <NomBoisson {...props} types={types} />}
                      />
                      <Tooltip {...INFOBULLE} formatter={(value) => `${Number(value)} boissons`} />
                      <Bar
                        dataKey="quantite"
                        name="Quantité"
                        {...animation}
                        fill={couleurType(undefined)}
                        background={{ fill: COULEUR_PISTE, radius: 4 }}
                        radius={[0, 6, 6, 0]}
                        maxBarSize={18}
                      >
                        {barres.map((item) => (
                          <Cell key={item.produit} fill={couleurType(types.get(item.produit))} />
                        ))}
                        <LabelList
                          dataKey="quantite"
                          position="right"
                          fill="var(--color-slate-900)"
                          fontSize={12}
                          fontWeight={600}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                {typesVendus.length > 0 ? (
                  <ul
                    aria-label="Couleurs par type de boisson"
                    className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700"
                  >
                    {typesVendus.map((type) => (
                      <li key={type} className="flex items-center gap-1">
                        <span
                          aria-hidden="true"
                          className="size-3 rounded-sm"
                          style={{ backgroundColor: couleurType(type) }}
                        />
                        <TypeIcon type={type} />
                        {libelleType(type)}
                      </li>
                    ))}
                  </ul>
                ) : null}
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

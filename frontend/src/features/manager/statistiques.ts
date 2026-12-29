import type { BeverageSplit, DailySales } from '@/types'
import { formatWeekday } from '@/utils/format'

export interface VentesDuJour {
  key: string
  label: string
  chiffre_affaires: number
}

/** Sept derniers jours, y compris ceux sans vente, que l'API ne renvoie pas. */
export function septDerniersJours(ventes: DailySales[], maintenant = new Date()): VentesDuJour[] {
  const parJour = new Map(ventes.map(({ jour, chiffre_affaires }) => [jour, chiffre_affaires]))
  return Array.from({ length: 7 }, (_, index) => {
    const jour = new Date(
      Date.UTC(
        maintenant.getUTCFullYear(),
        maintenant.getUTCMonth(),
        maintenant.getUTCDate() - 6 + index,
      ),
    )
    const key = jour.toISOString().slice(0, 10)
    return { key, label: formatWeekday(key), chiffre_affaires: parJour.get(key) ?? 0 }
  })
}

/** Jour au plus gros chiffre d'affaires, ou null si rien n'a été vendu. */
export function meilleurJour(jours: VentesDuJour[]): VentesDuJour | null {
  return jours.reduce<VentesDuJour | null>(
    (meilleur, jour) =>
      jour.chiffre_affaires > (meilleur?.chiffre_affaires ?? 0) ? jour : meilleur,
    null,
  )
}

/** Classement des boissons vendues ; au-delà de la limite, le reste est regroupé. */
export function classerBoissons(ventes: BeverageSplit[], maximum: number): BeverageSplit[] {
  const triees = ventes
    .filter(({ quantite }) => quantite > 0)

    .toSorted((a, b) => b.quantite - a.quantite)
  if (triees.length <= maximum) return triees
  const reste = triees.slice(maximum - 1)
  return [
    ...triees.slice(0, maximum - 1),
    {
      produit: `Autres (${reste.length})`,
      quantite: reste.reduce((somme, { quantite }) => somme + quantite, 0),
    },
  ]
}

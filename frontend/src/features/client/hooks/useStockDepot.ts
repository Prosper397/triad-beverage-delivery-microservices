import { useCallback, useMemo } from 'react'

import { clientApiRoutes } from '@/api'
import { useApiResource } from '@/hooks/useApiResource'
import { usePeriodicRefresh } from '@/hooks/usePeriodicRefresh'
import type { LignePanier } from '@/types'

const REFRESH_INTERVAL_MS = 60_000

/** Quantités vendables dans le dépôt choisi. Le serveur reste seul juge à la commande. */
export function useStockDepot(depotId: number | null) {
  const { data, reload } = useApiResource(
    useCallback(
      async (options: { signal: AbortSignal }) => ({
        depotId,
        stocks: depotId === null ? [] : await clientApiRoutes.stocksDepot(depotId, options),
      }),
      [depotId],
    ),
    depotId !== null,
  )
  usePeriodicRefresh(() => {
    if (depotId !== null) void reload()
  }, REFRESH_INTERVAL_MS)

  const quantites = useMemo(
    () =>
      // Au changement de dépôt, les quantités du précédent ne valent plus rien.
      data !== null && depotId !== null && data.depotId === depotId
        ? new Map(data.stocks.map(({ produit_id, quantite }) => [produit_id, quantite]))
        : null,
    [data, depotId],
  )

  /** null : quantité inconnue (chargement ou panne), donc aucune limite affichée. */
  const disponible = useCallback(
    (produitId: number): number | null => (quantites ? (quantites.get(produitId) ?? 0) : null),
    [quantites],
  )

  return { disponible, recharger: reload }
}

/** Lignes du panier qui dépassent la quantité disponible. */
export function lignesEnTrop(
  lignes: LignePanier[],
  disponible: (produitId: number) => number | null,
): Array<{ produitId: number; surplus: number }> {
  return lignes.flatMap(({ produit, quantite }) => {
    const stock = disponible(produit.id)
    return stock !== null && quantite > stock
      ? [{ produitId: produit.id, surplus: quantite - stock }]
      : []
  })
}

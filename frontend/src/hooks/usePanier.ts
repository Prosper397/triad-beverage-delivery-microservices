import { useCallback, useMemo, useState } from 'react'

import type { LignePanier, ProduitBase } from '@/types'

export interface Panier<P extends ProduitBase> {
  lignes: LignePanier<P>[]
  total: number
  articles: number
  quantite: (produitId: number) => number
  ajuster: (produitId: number, delta: number) => void
  vider: () => void
}

/** Quantités choisies dans un catalogue : panier du client et vente de l'agent. */
export function usePanier<P extends ProduitBase>(catalogue: P[] | null): Panier<P> {
  const [quantites, setQuantites] = useState<Record<number, number>>({})

  const lignes = useMemo(
    () =>
      Object.entries(quantites).flatMap(([id, quantite]) => {
        const produit = catalogue?.find((candidat) => candidat.id === Number(id))
        return produit ? [{ produit, quantite, sousTotal: produit.prix * quantite }] : []
      }),
    [quantites, catalogue],
  )

  const ajuster = useCallback((produitId: number, delta: number) => {
    setQuantites(({ [produitId]: actuelle = 0, ...autres }) => {
      const suivante = actuelle + delta
      return suivante > 0 ? { ...autres, [produitId]: suivante } : autres
    })
  }, [])

  return {
    lignes,
    total: lignes.reduce((somme, ligne) => somme + ligne.sousTotal, 0),
    articles: lignes.reduce((somme, ligne) => somme + ligne.quantite, 0),
    quantite: (produitId) => quantites[produitId] ?? 0,
    ajuster,
    vider: useCallback(() => setQuantites({}), []),
  }
}

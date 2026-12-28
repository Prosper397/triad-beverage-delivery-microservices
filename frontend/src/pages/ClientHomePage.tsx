import { MapPin, ReceiptText, SearchX, ShoppingBasket, Wine } from 'lucide-react'
import { useMemo, useState } from 'react'

import { clientApiRoutes } from '../api/client'
import { CommandesCard } from '../components/client/CommandesCard'
import { LivraisonPanel } from '../components/client/LivraisonPanel'
import { PanierCard, type LignePanier } from '../components/client/PanierCard'
import { ProduitCard } from '../components/client/ProduitCard'
import { FiltreCatalogue } from '../components/FiltreCatalogue'
import { AppHeader, type NavSection } from '../components/layout/AppHeader'
import { RetryError } from '../components/RetryError'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Skeleton } from '../components/ui/Skeleton'
import { useApiResource } from '../hooks/useApiResource'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { filtrerProduits } from '../utils/catalogue'
import { formatFcfa } from '../utils/format'

const SECTIONS: readonly NavSection[] = [
  { href: '#catalogue', label: 'Catalogue', icon: Wine },
  { href: '#panier', label: 'Panier', icon: ShoppingBasket },
  { href: '#livraison', label: 'Livraison', icon: MapPin },
  { href: '#commandes', label: 'Mes commandes', icon: ReceiptText },
]

const GRILLE = 'mt-5 grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3'

export function ClientHomePage() {
  const profil = useApiResource(clientApiRoutes.me)
  const produits = useApiResource(clientApiRoutes.produits)
  const depots = useApiResource(clientApiRoutes.pointsDepot)
  const commandes = useApiResource(clientApiRoutes.mesCommandes)

  const [recherche, setRecherche] = useState('')
  const [typeChoisi, setTypeChoisi] = useState<string | null>(null)
  const [quantites, setQuantites] = useState<Record<number, number>>({})
  const rechercheStable = useDebouncedValue(recherche)

  const produitsFiltres = useMemo(
    () => filtrerProduits(produits.data ?? [], rechercheStable, typeChoisi),
    [produits.data, rechercheStable, typeChoisi],
  )

  const panier = useMemo<LignePanier[]>(
    () =>
      Object.entries(quantites).flatMap(([id, quantite]) => {
        const produit = (produits.data ?? []).find((p) => p.id === Number(id))
        return produit ? [{ produit, quantite, sousTotal: produit.prix * quantite }] : []
      }),
    [quantites, produits.data],
  )
  const total = panier.reduce((somme, ligne) => somme + ligne.sousTotal, 0)
  const articles = panier.reduce((somme, ligne) => somme + ligne.quantite, 0)

  function ajusterQuantite(produitId: number, delta: number): void {
    setQuantites((courantes) => {
      const suivante = Math.max(0, (courantes[produitId] ?? 0) + delta)
      const copie = { ...courantes }
      if (suivante === 0) delete copie[produitId]
      else copie[produitId] = suivante
      return copie
    })
  }

  return (
    <div className={`min-h-dvh animate-fade ${articles > 0 ? 'pb-24 lg:pb-0' : ''}`}>
      <title>Espace client — Triad</title>
      <AppHeader role="client" profil={profil.data} sections={SECTIONS} />

      <main id="contenu" tabIndex={-1} className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:grid-rows-[auto_1fr] lg:gap-8 lg:py-8">
        <section id="catalogue" aria-labelledby="titre-catalogue" className="min-w-0">
          <h1 id="titre-catalogue" className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Bonjour{profil.data ? `, ${profil.data.nom}` : ''}
          </h1>
          <p className="mb-5 mt-1 text-sm text-slate-600 sm:text-base">
            Choisissez vos boissons, puis validez au point de dépôt.
          </p>
          <FiltreCatalogue
            produits={produits.data ?? []}
            recherche={recherche}
            onRecherche={setRecherche}
            type={typeChoisi}
            onType={setTypeChoisi}
            resultats={produitsFiltres.length}
          />

          {produits.error && !produits.data ? (
            <div className="mt-5">
              <RetryError
                message={produits.error}
                onRetry={() => {
                  void produits.reload()
                }}
              />
            </div>
          ) : !produits.data ? (
            <div role="status" aria-label="Chargement du catalogue" className={GRILLE}>
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-32 rounded-2xl sm:h-72" />
              ))}
            </div>
          ) : produitsFiltres.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Aucune boisson trouvée"
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setRecherche('')
                    setTypeChoisi(null)
                  }}
                >
                  Afficher tout le catalogue
                </Button>
              }
            >
              Essayez un autre nom ou un autre type.
            </EmptyState>
          ) : (
            <div className={GRILLE}>
              {produitsFiltres.map((produit) => (
                <ProduitCard
                  key={produit.id}
                  produit={produit}
                  quantite={quantites[produit.id] ?? 0}
                  onChange={(delta) => ajusterQuantite(produit.id, delta)}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="min-w-0 space-y-6 lg:row-span-2" aria-label="Panier et livraison">
          <PanierCard
            lignes={panier}
            total={total}
            onChange={ajusterQuantite}
            onVider={() => setQuantites({})}
          />
          <LivraisonPanel
            depots={depots}
            lignes={panier}
            total={total}
            onCommandePassee={() => {
              setQuantites({})
              void commandes.reload()
            }}
          />
        </aside>

        <div className="min-w-0">
          <CommandesCard commandes={commandes} />
        </div>
        {articles > 0 ? (
          <a
            href="#panier"
            className="fixed inset-x-4 bottom-4 z-20 flex min-h-14 animate-rise items-center justify-between gap-3 rounded-2xl bg-brand-700 px-5 text-sm font-semibold text-white shadow-overlay lg:hidden"
          >
            <span className="flex items-center gap-2">
              <ShoppingBasket aria-hidden="true" className="size-5 text-accent-400" />
              Voir le panier ({articles})
            </span>
            <span className="font-display text-base font-bold">{formatFcfa(total)}</span>
          </a>
        ) : null}
      </main>
    </div>
  )
}

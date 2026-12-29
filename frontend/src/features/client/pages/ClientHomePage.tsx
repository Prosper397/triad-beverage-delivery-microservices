import { MapPin, ReceiptText, SearchX, ShoppingBasket, Wine } from 'lucide-react'
import { useMemo, useState } from 'react'

import { clientApiRoutes } from '@/api'
import { ErreurSection } from '@/components/erreurs/ErreurSection'
import { AppHeader, type NavSection } from '@/components/layout/AppHeader'
import { FiltreCatalogue } from '@/components/produits/FiltreCatalogue'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Etapes } from '@/components/ui/Etapes'
import { Montant } from '@/components/ui/Montant'
import { ResourceView } from '@/components/ui/ResourceView'
import { SkeletonGroup } from '@/components/ui/Skeleton'
import { useApiResource } from '@/hooks/useApiResource'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { usePanier } from '@/hooks/usePanier'
import { filtrerProduits } from '@/utils/catalogue'
import { depotParDefaut } from '@/utils/depots'

import { CommandesCard } from '../components/CommandesCard'
import { LivraisonPanel } from '../components/LivraisonPanel'
import { PanierCard } from '../components/PanierCard'
import { ProduitCard, ProduitCardSkeleton } from '../components/ProduitCard'
import type { PositionVerifiee } from '../hooks/useCommande'
import { lignesEnTrop, useStockDepot } from '../hooks/useStockDepot'

const SECTIONS: readonly NavSection[] = [
  { href: '#catalogue', label: 'Catalogue', icon: Wine },
  { href: '#panier', label: 'Panier', icon: ShoppingBasket },
  { href: '#livraison', label: 'Point de dépôt', icon: MapPin },
  { href: '#commandes', label: 'Mes commandes', icon: ReceiptText },
]

const ETAPES = [
  { titre: 'Boissons', href: '#catalogue' },
  { titre: 'Point de dépôt', href: '#livraison' },
  { titre: 'Ma position', href: '#livraison' },
  { titre: 'Validation', href: '#livraison' },
] as const

const CONSIGNES = [
  'choisissez vos boissons avec le bouton +.',
  'choisissez votre point de dépôt, ou laissez-nous trouver le plus proche.',
  'appuyez sur « Vérifier ma position » : votre commande sera livrée à cet endroit.',
  'tout est prêt, appuyez sur « Valider la commande ».',
] as const

const CONSIGNE_TROP_LOIN =
  'votre position est hors de la zone de livraison. Choisissez un autre point de dépôt.'
const CONSIGNE_STOCK =
  'votre panier dépasse le stock de ce point de dépôt. Réduisez-le, ou changez de point de dépôt.'

const GRILLE = 'mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3'

export function ClientHomePage() {
  const profil = useApiResource(clientApiRoutes.me)
  const produits = useApiResource(clientApiRoutes.produits)
  const depots = useApiResource(clientApiRoutes.pointsDepot)
  const commandes = useApiResource(clientApiRoutes.mesCommandes)

  const [recherche, setRecherche] = useState('')
  const [typeChoisi, setTypeChoisi] = useState<string | null>(null)
  const [depotChoisi, setDepotChoisi] = useState<number | null>(null)
  const [position, setPosition] = useState<PositionVerifiee | null>(null)
  const rechercheStable = useDebouncedValue(recherche)

  const produitsFiltres = useMemo(
    () => filtrerProduits(produits.data ?? [], rechercheStable, typeChoisi),
    [produits.data, rechercheStable, typeChoisi],
  )

  const panier = usePanier(produits.data)
  const { articles, total } = panier

  const listeDepots = depots.data ?? []
  const depot =
    listeDepots.find(({ id }) => id === depotChoisi) ?? depotParDefaut(listeDepots) ?? null
  const stock = useStockDepot(depot?.id ?? null)
  const stockDepasse = lignesEnTrop(panier.lignes, stock.disponible).length > 0

  const positionValide =
    position !== null &&
    position.autorise &&
    (depotChoisi === null || depotChoisi === position.depotId)
  const etape = articles === 0 ? 0 : positionValide ? 3 : depotChoisi === null && !position ? 1 : 2

  const tropLoin =
    etape === 2 &&
    position !== null &&
    !position.autorise &&
    (depotChoisi === null || depotChoisi === position.depotId)

  return (
    <div className={`min-h-dvh ${articles > 0 ? 'pb-24 lg:pb-0' : ''}`}>
      <title>Espace client — Triad</title>
      <AppHeader role="client" profil={profil.data} sections={SECTIONS} />

      <main
        id="contenu"
        tabIndex={-1}
        className="mx-auto grid max-w-7xl animate-page gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:grid-rows-[auto_1fr] lg:gap-8 lg:py-8"
      >
        <section id="catalogue" aria-labelledby="titre-catalogue" className="min-w-0">
          <p className="surtitre mb-1">Nos boissons</p>
          <h1 id="titre-catalogue" className="titre-page">
            Bonjour{profil.data ? `, ${profil.data.nom}` : ''}
          </h1>
          <p className="mb-4 mt-1 text-sm text-slate-600 sm:text-base">
            Commandez en 4 étapes simples.
          </p>
          <div className="mb-6">
            <Etapes
              label="Étapes de la commande"
              etapes={ETAPES}
              courante={etape}
              consigne={
                stockDepasse ? CONSIGNE_STOCK : tropLoin ? CONSIGNE_TROP_LOIN : CONSIGNES[etape]
              }
            />
          </div>
          <FiltreCatalogue
            produits={produits.data ?? []}
            recherche={recherche}
            onRecherche={setRecherche}
            type={typeChoisi}
            onType={setTypeChoisi}
            resultats={produitsFiltres.length}
          />
          {depot ? (
            <p className="mt-3 text-sm text-slate-600">
              Quantités disponibles à : <strong>{depot.nom}</strong>.{' '}
              <a href="#livraison" className="text-brand-700 underline underline-offset-2">
                Changer
              </a>
            </p>
          ) : null}

          <ResourceView
            resource={produits}
            skeleton={
              <SkeletonGroup label="Chargement du catalogue" className={GRILLE}>
                {Array.from({ length: 6 }, (_, index) => (
                  <ProduitCardSkeleton key={index} />
                ))}
              </SkeletonGroup>
            }
          >
            {() =>
              produitsFiltres.length === 0 ? (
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
                  {produitsFiltres.map((produit, index) => (
                    <ProduitCard
                      key={produit.id}
                      produit={produit}
                      prioritaire={index < 3}
                      quantite={panier.quantite(produit.id)}
                      onChange={(delta) => panier.ajuster(produit.id, delta)}
                      disponible={stock.disponible(produit.id)}
                    />
                  ))}
                </div>
              )
            }
          </ResourceView>
        </section>

        <aside className="min-w-0 space-y-6 lg:row-span-2" aria-label="Panier et livraison">
          <ErreurSection nom="Mon panier">
            <PanierCard
              lignes={panier.lignes}
              total={total}
              onChange={panier.ajuster}
              onVider={panier.vider}
              disponible={stock.disponible}
            />
          </ErreurSection>
          <ErreurSection nom="Point de dépôt" cle={depots.data}>
            <LivraisonPanel
              depots={depots}
              lignes={panier.lignes}
              total={total}
              depotChoisi={depotChoisi}
              onDepotChoisi={setDepotChoisi}
              position={position}
              onPosition={setPosition}
              onCommandePassee={() => {
                panier.vider()
                void commandes.reload()
                void stock.recharger()
              }}
              stockDepasse={stockDepasse}
              onRefus={() => {
                void stock.recharger()
              }}
            />
          </ErreurSection>
        </aside>

        <div className="min-w-0">
          <ErreurSection nom="Mes commandes" cle={commandes.data}>
            <CommandesCard
              commandes={commandes}
              onAnnulee={() => {
                void commandes.reload()
                void stock.recharger()
              }}
            />
          </ErreurSection>
        </div>
        {articles > 0 ? (
          <a
            href="#panier"
            className="fixed inset-x-4 bottom-4 z-20 flex min-h-14 animate-rise items-center justify-between gap-3 rounded-2xl bg-brand-600 px-5 text-sm font-semibold text-on-brand shadow-overlay lg:hidden"
          >
            <span className="flex items-center gap-2">
              <ShoppingBasket aria-hidden="true" className="size-5" />
              Voir le panier ({articles})
            </span>
            <Montant valeur={total} className="text-lg" />
          </a>
        ) : null}
      </main>
    </div>
  )
}

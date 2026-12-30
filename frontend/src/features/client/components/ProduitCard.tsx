import { ProduitImage } from '@/components/produits/ProduitImage'
import { StockProduit } from '@/components/produits/StockProduit'
import { TypeBadge } from '@/components/produits/TypeBoisson'
import { Montant } from '@/components/ui/Montant'
import { Skeleton } from '@/components/ui/Skeleton'
import { Stepper } from '@/components/ui/Stepper'
import type { Produit } from '@/types'

interface ProduitCardProps {
  produit: Produit
  quantite: number
  onChange: (delta: number) => void
  /** Stock du dépôt choisi ; null s'il est inconnu. */
  disponible: number | null
  /** Carte visible sans défiler. */
  prioritaire?: boolean
}

/** Ligne horizontale sur mobile, carte verticale à partir de la tablette. */
export function ProduitCard({
  produit,
  quantite,
  onChange,
  disponible,
  prioritaire = false,
}: ProduitCardProps) {
  return (
    <article
      className={`group rendu-differe flex overflow-hidden rounded-2xl border bg-card shadow-card transition hover:border-brand-200 hover:shadow-raised motion-safe:sm:hover:-translate-y-0.5 sm:flex-col ${
        quantite > 0 ? 'border-brand-500 ring-3 ring-brand-50' : 'border-line'
      }`}
    >
      <div className="relative my-2 ml-2 w-20 shrink-0 overflow-hidden rounded-xl sm:mx-3 sm:mb-0 sm:mt-3 sm:w-auto">
        <ProduitImage
          nom={produit.nom}
          imageUrl={produit.image_url}
          prioritaire={prioritaire}
          className="size-full transition-transform motion-safe:group-hover:scale-105 sm:h-auto"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
        <div>
          <TypeBadge type={produit.type} />
        </div>
        <h2 className="mt-2 text-base font-semibold leading-snug tracking-tight text-slate-900 sm:min-h-11">
          {produit.nom}
        </h2>
        {/* Hauteur réservée : la carte ne bouge pas à l'arrivée du stock. */}
        <div className="mt-1 min-h-4">
          {disponible !== null ? <StockProduit quantite={disponible} /> : null}
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-2 pt-2">
          <p>
            <Montant valeur={produit.prix} className="text-xl text-brand-700" />
          </p>
          <Stepper nom={produit.nom} quantite={quantite} onChange={onChange} max={disponible} />
        </div>
      </div>
    </article>
  )
}

/** Mêmes dimensions que la carte : rien ne bouge à l'arrivée du catalogue. */
export function ProduitCardSkeleton() {
  return (
    <div className="flex overflow-hidden rounded-2xl border border-line bg-card shadow-card sm:flex-col">
      <Skeleton className="my-2 ml-2 w-20 shrink-0 sm:mx-3 sm:mb-0 sm:mt-3 sm:aspect-[4/3] sm:w-auto" />
      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
        <Skeleton className="h-6 w-16 rounded-full" />
        <div className="mt-2 sm:min-h-11">
          <Skeleton className="h-5 w-3/4" />
        </div>
        <Skeleton className="mt-1 h-4 w-20" />
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <Skeleton className="h-7 w-20" />
          <Skeleton className="h-11 w-28 sm:h-9" />
        </div>
      </div>
    </div>
  )
}

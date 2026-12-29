import { ProduitImage } from '@/components/produits/ProduitImage'
import { TypeBadge } from '@/components/produits/TypeBoisson'
import { Montant } from '@/components/ui/Montant'
import { Stepper } from '@/components/ui/Stepper'
import type { Produit } from '@/types'

interface ProduitCardProps {
  produit: Produit
  quantite: number
  onChange: (delta: number) => void
}

/** Ligne horizontale sur mobile, carte verticale à partir de la tablette. */
export function ProduitCard({ produit, quantite, onChange }: ProduitCardProps) {
  return (
    <article
      className={`group flex overflow-hidden rounded-2xl border bg-card shadow-card transition duration-200 hover:border-brand-200 hover:shadow-raised motion-safe:sm:hover:-translate-y-0.5 sm:flex-col ${
        quantite > 0 ? 'border-brand-500 ring-3 ring-brand-50' : 'border-line'
      }`}
    >
      <div className="relative my-2 ml-2 w-20 shrink-0 overflow-hidden rounded-xl sm:mx-3 sm:mb-0 sm:mt-3 sm:w-auto">
        <ProduitImage
          nom={produit.nom}
          imageUrl={produit.image_url}
          className="size-full transition-transform duration-300 motion-safe:group-hover:scale-105 sm:h-auto"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
        <div>
          <TypeBadge type={produit.type} />
        </div>
        <h2 className="mt-2 text-base font-semibold leading-snug tracking-tight text-slate-900 sm:min-h-11">
          {produit.nom}
        </h2>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-2 pt-2">
          <p>
            <Montant valeur={produit.prix} className="text-xl text-brand-700" />
          </p>
          <Stepper nom={produit.nom} quantite={quantite} onChange={onChange} />
        </div>
      </div>
    </article>
  )
}

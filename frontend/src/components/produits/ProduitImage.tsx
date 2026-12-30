import { IMAGE_PRODUIT_PAR_DEFAUT, visuelProduit } from '@/utils/produitImage'

interface ProduitImageProps {
  nom: string
  imageUrl?: string | null
  className?: string
  /** Image décorative quand le nom du produit est déjà écrit à côté. */
  decorative?: boolean
  /** Visible dès l'ouverture de la page : chargée sans attendre. */
  prioritaire?: boolean
}

/** Visuel 4:3 d'un produit, remplacé par l'image par défaut s'il est introuvable. */
export function ProduitImage({
  nom,
  imageUrl,
  className = '',
  decorative = false,
  prioritaire = false,
}: ProduitImageProps) {
  const visuel = visuelProduit(nom, imageUrl)
  return (
    <img
      key={visuel.src}
      src={visuel.src}
      alt={decorative ? '' : visuel.alt}
      width={800}
      height={600}
      loading={prioritaire ? 'eager' : 'lazy'}
      fetchPriority={prioritaire ? 'high' : 'auto'}
      decoding="async"
      onError={(event) => {
        const image = event.currentTarget
        if (!image.src.endsWith(IMAGE_PRODUIT_PAR_DEFAUT)) {
          image.src = IMAGE_PRODUIT_PAR_DEFAUT
        }
      }}
      className={`aspect-[4/3] bg-surface-sunken object-cover ${className}`}
    />
  )
}

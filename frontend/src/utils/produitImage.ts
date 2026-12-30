import images from '@/data/produits-images.json'

interface VisuelDefini {
  fichier: string
  alt: string
}

const VISUELS = images as Record<string, VisuelDefini>

export const IMAGE_PRODUIT_PAR_DEFAUT = '/images/produits/default.svg'

/** Transforme « Jus d'orange 1L » en « jus-d-orange-1l ». */
export function slugProduit(nom: string): string {
  return nom
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export interface VisuelProduit {
  src: string
  alt: string
}

/** Retourne l'image du produit : image_url, puis mapping local, puis défaut. */
export function visuelProduit(nom: string, imageUrl?: string | null): VisuelProduit {
  const visuel = VISUELS[slugProduit(nom)]
  const url = imageUrl?.trim()
  if (url) {
    // La description ne vaut que pour la photo qu'elle décrit.
    return { src: url, alt: visuel && url.endsWith(visuel.fichier) ? visuel.alt : nom }
  }
  if (visuel) {
    return {
      src: `/images/produits/${visuel.fichier}`,
      alt: visuel.alt,
    }
  }
  return {
    src: IMAGE_PRODUIT_PAR_DEFAUT,
    alt: `Visuel indisponible pour ${nom}`,
  }
}

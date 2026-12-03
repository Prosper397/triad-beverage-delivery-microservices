import images from '../data/produits-images.json'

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

/** Retourne l'image locale du produit, ou le visuel par défaut. */
export function visuelProduit(nom: string): VisuelProduit {
  const visuel = VISUELS[slugProduit(nom)]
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

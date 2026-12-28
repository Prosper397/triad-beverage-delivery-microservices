interface ProduitFiltrable {
  nom: string
  type: string
}

const LIBELLES_TYPE: Record<string, string> = {
  soda: 'Sodas',
  jus: 'Jus',
  eau: 'Eaux',
  biere: 'Bières',
  energisant: 'Énergisants',
  laitier: 'Laitiers',
}

const ORDRE_TYPES = Object.keys(LIBELLES_TYPE)

function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/** Clé stable d'un type : sans accent ni majuscule. */
export const cleType = normaliser

/** Libellé affichable d'un type ; un type saisi librement est rendu tel quel. */
export function libelleType(type: string): string {
  return LIBELLES_TYPE[normaliser(type)] ?? type
}

/** Types présents au catalogue, les types connus en premier. */
export function typesDuCatalogue(produits: ProduitFiltrable[]): string[] {
  const rang = (type: string) => {
    const index = ORDRE_TYPES.indexOf(normaliser(type))
    return index === -1 ? ORDRE_TYPES.length : index
  }
  return [...new Set(produits.map((produit) => produit.type))].sort(
    (a, b) => rang(a) - rang(b) || a.localeCompare(b, 'fr'),
  )
}

/** Filtre par type exact (null = tous) et par nom, sans tenir compte des accents. */
export function filtrerProduits<T extends ProduitFiltrable>(
  produits: T[],
  recherche: string,
  type: string | null,
): T[] {
  const terme = normaliser(recherche)
  return produits.filter(
    (produit) =>
      (type === null || produit.type === type) &&
      normaliser(produit.nom).includes(terme),
  )
}

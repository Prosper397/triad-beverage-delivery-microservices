/** Champs communs aux trois services ; l'API agent ne renvoie pas la photo. */
export interface ProduitBase {
  id: number
  nom: string
  type: string
  prix: number
}

export interface Produit extends ProduitBase {
  image_url: string | null
}

export type ProduitPayload = Omit<Produit, 'id'>

export interface LigneCommandePayload {
  produit_id: number
  quantite: number
}

export interface LignePanier<P extends ProduitBase = Produit> {
  produit: P
  quantite: number
  sousTotal: number
}

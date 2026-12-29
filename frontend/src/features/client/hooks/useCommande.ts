import { useState } from 'react'

import { clientApiRoutes, getErrorMessage } from '@/api'
import { useToast } from '@/components/ui/toastContext'
import { useAction } from '@/hooks/useAction'
import type { CommandeCreee, Coordonnees, Depot, LignePanier } from '@/types'
import { depotLePlusProche, depotParDefaut, distanceKm } from '@/utils/depots'
import { lirePosition } from '@/utils/geolocation'

/** Adresse de livraison : position contrôlée par l'API, valable pour un seul dépôt. */
export interface PositionVerifiee extends Coordonnees {
  depotId: number
  distanceKm: number
  /** Rayon de la zone de livraison du dépôt. */
  distanceMaxKm: number
  autorise: boolean
}

export type ModeVerification = 'position' | 'proche'

interface OptionsCommande {
  depots: Depot[]
  lignes: LignePanier[]
  depotChoisi: number | null
  onDepotChoisi: (id: number) => void
  position: PositionVerifiee | null
  onPosition: (position: PositionVerifiee | null) => void
  onCommandePassee: () => void
  /** Le panier dépasse le stock du dépôt. */
  stockDepasse: boolean
  /** Commande refusée : le stock affiché n'est peut-être plus à jour. */
  onRefus: () => void
}

function raisonDuBlocage(
  lignes: LignePanier[],
  position: PositionVerifiee | null,
  stockDepasse: boolean,
): string | null {
  if (lignes.length === 0) return 'Ajoutez d’abord une boisson à votre panier.'
  if (stockDepasse) return 'Votre panier dépasse le stock de ce point de dépôt.'
  if (!position) return 'Appuyez d’abord sur « Vérifier ma position ».'
  if (!position.autorise) return 'Vous êtes hors de la zone de livraison de ce point de dépôt.'
  return null
}

/** Règles de la commande : dépôt retenu, contrôle de la zone de livraison et envoi. */
export function useCommande({
  depots,
  lignes,
  depotChoisi,
  onDepotChoisi,
  position,
  onPosition,
  onCommandePassee,
  stockDepasse,
  onRefus,
}: OptionsCommande) {
  const toast = useToast()
  const envoi = useAction('La commande n’a pas pu être envoyée. Réessayez.')
  const [verification, setVerification] = useState<ModeVerification | null>(null)
  const [positionErreur, setPositionErreur] = useState<string | null>(null)
  const [derniereCommande, setDerniereCommande] = useState<CommandeCreee | null>(null)

  const depot = depots.find((point) => point.id === depotChoisi) ?? depotParDefaut(depots)
  // La vérification ne vaut que pour le dépôt contre lequel elle a été faite.
  const positionCourante = depot && position?.depotId === depot.id ? position : null
  const plusProche = position ? depotLePlusProche(position, depots) : null
  // Ne proposer un autre dépôt que s'il permet vraiment de commander.
  const alternative =
    position &&
    plusProche &&
    plusProche.id !== depot?.id &&
    distanceKm(position, plusProche) <= position.distanceMaxKm
      ? plusProche
      : null

  function choisirDepot(id: number): void {
    onDepotChoisi(id)
    setPositionErreur(null)
  }

  async function verifierPosition(mode: ModeVerification): Promise<void> {
    if (!depot) return
    setVerification(mode)
    setPositionErreur(null)
    try {
      const coordonnees = await lirePosition()
      const cible = (mode === 'proche' ? depotLePlusProche(coordonnees, depots) : null) ?? depot
      if (cible.id !== depot.id) choisirDepot(cible.id)
      const resultat = await clientApiRoutes.distanceCheck({
        point_depot_id: cible.id,
        ...coordonnees,
      })
      onPosition({
        depotId: cible.id,
        ...coordonnees,
        distanceKm: resultat.distance_km,
        distanceMaxKm: resultat.distance_max_km,
        autorise: resultat.autorise,
      })
    } catch (erreur) {
      onPosition(null)
      setPositionErreur(getErrorMessage(erreur, 'Vérification de position impossible.'))
    } finally {
      setVerification(null)
    }
  }

  async function passerCommande(): Promise<void> {
    if (!depot || !positionCourante?.autorise || lignes.length === 0 || stockDepasse) return
    setDerniereCommande(null)
    await envoi.executer(async () => {
      const commande = await clientApiRoutes
        .creerCommande({
          point_depot_id: depot.id,
          latitude: positionCourante.latitude,
          longitude: positionCourante.longitude,
          lignes: lignes.map(({ produit, quantite }) => ({ produit_id: produit.id, quantite })),
        })
        .catch((erreur: unknown) => {
          onRefus()
          throw erreur
        })
      setDerniereCommande(commande)
      toast(`Commande #${commande.id} enregistrée`)
      onCommandePassee()
    })
  }

  return {
    depot,
    choisirDepot,
    verification,
    verifierPosition,
    positionErreur,
    positionCourante,
    plusProche,
    alternative,
    passerCommande,
    envoiEnCours: envoi.enCours,
    envoiErreur: envoi.erreur,
    derniereCommande,
    raisonBlocage: raisonDuBlocage(lignes, positionCourante, stockDepasse),
  }
}

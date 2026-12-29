import { useState } from 'react'

import { agentApiRoutes } from '@/api'
import { useToast } from '@/components/ui/toastContext'
import { useAction } from '@/hooks/useAction'
import { usePanier } from '@/hooks/usePanier'
import type { Coordonnees, ProduitBase } from '@/types'
import { lirePosition } from '@/utils/geolocation'

/** Vente directe : client, dépôt et position facultatifs, boissons et envoi. */
export function useSaisieVente(catalogue: ProduitBase[] | null, onSaved: () => void) {
  const toast = useToast()
  const panier = usePanier(catalogue)
  const gps = useAction('Impossible de lire votre position.')
  const envoi = useAction('Enregistrement de la vente impossible.')
  const [telephone, setTelephone] = useState('')
  const [depotId, setDepotId] = useState('')
  const [coordonnees, setCoordonnees] = useState<Coordonnees | null>(null)
  const [manques, setManques] = useState({ telephone: false, boissons: false })

  function changerTelephone(valeur: string): void {
    setTelephone(valeur)
    setManques((courants) => ({ ...courants, telephone: false }))
  }

  function capturerPosition(): Promise<void> {
    setCoordonnees(null)
    return gps.executer(async () => setCoordonnees(await lirePosition()))
  }

  async function enregistrer(): Promise<void> {
    envoi.effacerErreur()
    const absents = { telephone: !telephone.trim(), boissons: panier.lignes.length === 0 }
    // Un seul message à la fois : le téléphone est demandé en premier.
    setManques({ ...absents, boissons: absents.boissons && !absents.telephone })
    if (absents.telephone || absents.boissons) return

    await envoi.executer(async () => {
      const vente = await agentApiRoutes.creerVente({
        client_telephone: telephone.replace(/\s/g, ''),
        point_depot_id: depotId ? Number(depotId) : null,
        latitude: coordonnees?.latitude ?? null,
        longitude: coordonnees?.longitude ?? null,
        montant_percu: panier.total,
        lignes: panier.lignes.map(({ produit, quantite }) => ({
          produit_id: produit.id,
          quantite,
        })),
      })
      toast(`Vente #${vente.id} enregistrée`)
      setTelephone('')
      setDepotId('')
      setCoordonnees(null)
      panier.vider()
      onSaved()
    })
  }

  return {
    panier,
    telephone,
    changerTelephone,
    telephoneErreur: manques.telephone ? 'Renseignez le téléphone du client.' : null,
    depotId,
    setDepotId,
    coordonnees,
    capturerPosition,
    localisationEnCours: gps.enCours,
    gpsErreur: gps.erreur,
    enregistrer,
    envoiEnCours: envoi.enCours,
    erreur: manques.boissons ? 'Ajoutez au moins une boisson.' : envoi.erreur,
  }
}

import { useState } from 'react'

import { agentApiRoutes, getErrorMessage } from '@/api'
import { useToast } from '@/components/ui/toastContext'
import type { Livraison } from '@/types'
import { lirePosition } from '@/utils/geolocation'

/** Prise en charge et confirmation d'une livraison, une seule à la fois. */
export function useActionsLivraison(onChanged: () => Promise<void>) {
  const toast = useToast()
  const [enCours, setEnCours] = useState<number | null>(null)
  const [echec, setEchec] = useState<{ livraisonId: number; message: string } | null>(null)

  async function executer(
    livraison: Livraison,
    action: () => Promise<unknown>,
    succes: string,
    prefixeErreur: string,
  ): Promise<void> {
    setEnCours(livraison.id)
    setEchec(null)
    try {
      await action()
      toast(succes)
      // Le bouton reste bloqué jusqu'à la mise à jour des listes.
      await onChanged()
    } catch (erreur) {
      setEchec({
        livraisonId: livraison.id,
        message: `${prefixeErreur} ${getErrorMessage(erreur, 'Réessayez.')}`,
      })
    } finally {
      setEnCours(null)
    }
  }

  const prendre = (livraison: Livraison) =>
    executer(
      livraison,
      () => agentApiRoutes.prendre(livraison.id),
      `Commande #${livraison.id} ajoutée à votre tournée`,
      'Prise en charge impossible.',
    )

  const livrer = (livraison: Livraison) =>
    executer(
      livraison,
      async () => {
        const { latitude, longitude } = await lirePosition()
        await agentApiRoutes.livrer(livraison.id, latitude, longitude)
      },
      `Livraison #${livraison.id} confirmée. Bravo !`,
      'La livraison n’est pas encore confirmée.',
    )

  return { enCours, echec, prendre, livrer }
}

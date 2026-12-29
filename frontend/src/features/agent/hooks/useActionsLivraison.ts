import { useState } from 'react'

import { agentApiRoutes, getErrorMessage } from '@/api'
import { useToast } from '@/components/ui/toastContext'
import type { ApiResource } from '@/hooks/useApiResource'
import type { Livraison } from '@/types'
import { lirePosition } from '@/utils/geolocation'

interface OptionsActions {
  disponibles: ApiResource<Livraison[]>
  tournee: ApiResource<Livraison[]>
  onChanged: () => Promise<void>
  /** La livraison vient de changer de liste, avant même la réponse du serveur. */
  onDeplacee: () => void
}

/** Prise en charge et confirmation d'une livraison, une seule à la fois. */
export function useActionsLivraison({
  disponibles,
  tournee,
  onChanged,
  onDeplacee,
}: OptionsActions) {
  const toast = useToast()
  const [enCours, setEnCours] = useState<number | null>(null)
  const [echec, setEchec] = useState<{ livraisonId: number; message: string } | null>(null)

  /** Optimiste : la carte passe tout de suite dans la tournée, et revient en cas de refus. */
  async function prendre(livraison: Livraison): Promise<void> {
    const position = disponibles.data?.findIndex(({ id }) => id === livraison.id) ?? 0
    setEnCours(livraison.id)
    setEchec(null)
    disponibles.modifier((liste) => liste.filter(({ id }) => id !== livraison.id))
    tournee.modifier((liste) => [...liste, { ...livraison, statut: 'en_cours' }])
    onDeplacee()
    try {
      await agentApiRoutes.prendre(livraison.id)
      toast(`Commande #${livraison.id} ajoutée à votre tournée`)
    } catch (erreur) {
      tournee.modifier((liste) => liste.filter(({ id }) => id !== livraison.id))
      disponibles.modifier((liste) => liste.toSpliced(position, 0, livraison))
      toast(`Prise en charge impossible. ${getErrorMessage(erreur, 'Réessayez.')}`, 'error')
    } finally {
      setEnCours(null)
    }
    // Le serveur a le dernier mot : un autre agent a pu prendre la commande.
    await onChanged()
  }

  /** Jamais optimiste : seul le serveur juge la distance au client. */
  async function livrer(livraison: Livraison): Promise<void> {
    setEnCours(livraison.id)
    setEchec(null)
    try {
      const { latitude, longitude } = await lirePosition()
      await agentApiRoutes.livrer(livraison.id, latitude, longitude)
      toast(`Livraison #${livraison.id} confirmée. Bravo !`)
      // Le bouton reste bloqué jusqu'à la mise à jour des listes.
      await onChanged()
    } catch (erreur) {
      setEchec({
        livraisonId: livraison.id,
        message: `La livraison n’est pas encore confirmée. ${getErrorMessage(erreur, 'Réessayez.')}`,
      })
    } finally {
      setEnCours(null)
    }
  }

  return { enCours, echec, prendre, livrer }
}

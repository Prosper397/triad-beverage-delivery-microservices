import { useEffect, useEffectEvent } from 'react'
import { useOutletContext } from 'react-router-dom'

import type { ManagerProfil, Sale } from '../../api/manager'
import type { ApiResource } from '../../hooks/useApiResource'

export interface ManagerContext {
  profil: ApiResource<ManagerProfil>
  /** Chargées une seule fois pour le tableau de bord et la page Livraisons. */
  ventes: ApiResource<Sale[]>
  /** Abonne la page aux événements métier reçus en temps réel. */
  subscribe: (listener: () => void) => () => void
}

export function useManagerContext(): ManagerContext {
  return useOutletContext<ManagerContext>()
}

/** Exécute `onEvent` à chaque commande, vente ou changement de statut. */
export function useManagerEvents(onEvent: () => void): void {
  const { subscribe } = useManagerContext()
  const handleEvent = useEffectEvent(onEvent)

  useEffect(() => subscribe(() => handleEvent()), [subscribe])
}

import { useCallback, useState } from 'react'

import { getErrorMessage } from '@/api'

export interface Action {
  enCours: boolean
  erreur: string | null
  /** Lance l'action ; une erreur est traduite dans `erreur`, jamais propagée. */
  executer: (action: () => Promise<void>) => Promise<void>
  effacerErreur: () => void
}

/** Envoi déclenché par l'utilisateur : attente et message d'erreur. */
export function useAction(messageSecours: string): Action {
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  const executer = useCallback(
    async (action: () => Promise<void>) => {
      setEnCours(true)
      setErreur(null)
      try {
        await action()
      } catch (echec) {
        setErreur(getErrorMessage(echec, messageSecours))
      } finally {
        setEnCours(false)
      }
    },
    [messageSecours],
  )
  const effacerErreur = useCallback(() => setErreur(null), [])

  return { enCours, erreur, executer, effacerErreur }
}

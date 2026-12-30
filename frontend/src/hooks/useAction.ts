import { useCallback, useEffect, useRef, useState } from 'react'

import { getErrorMessage } from '@/api'

export interface Action {
  enCours: boolean
  erreur: string | null
  /**
   * Lance l'action ; une erreur est traduite dans `erreur`, jamais propagée.
   * Le signal sert aux lectures : une écriture envoyée ne doit pas être annulée.
   */
  executer: (action: (signal: AbortSignal) => Promise<void>) => Promise<void>
  /** Abandonne l'action en cours et efface l'erreur affichée. */
  annuler: () => void
}

/** Action déclenchée par l'utilisateur : attente, message d'erreur et annulation. */
export function useAction(messageSecours: string): Action {
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const courante = useRef<AbortController | null>(null)

  const executer = useCallback(
    async (action: (signal: AbortSignal) => Promise<void>) => {
      courante.current?.abort()
      const controleur = new AbortController()
      courante.current = controleur
      setEnCours(true)
      setErreur(null)
      try {
        await action(controleur.signal)
      } catch (echec) {
        if (!controleur.signal.aborted) setErreur(getErrorMessage(echec, messageSecours))
      } finally {
        // Une action plus récente gère elle-même l'attente.
        if (!controleur.signal.aborted) setEnCours(false)
      }
    },
    [messageSecours],
  )

  const annuler = useCallback(() => {
    courante.current?.abort()
    setEnCours(false)
    setErreur(null)
  }, [])

  useEffect(() => () => courante.current?.abort(), [])

  return { enCours, erreur, executer, annuler }
}

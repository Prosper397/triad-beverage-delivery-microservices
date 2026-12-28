import { useState } from 'react'

import { getErrorMessage } from '../api/errors'

/** Suppression en deux temps : choix de l'élément, puis confirmation. */
export function useSuppression<T extends { id: number }>(
  supprimer: (id: number) => Promise<void>,
  onDeleted: (cible: T) => void,
) {
  const [cible, setCible] = useState<T | null>(null)
  const [busy, setBusy] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  function choisir(element: T | null): void {
    setCible(element)
    setErreur(null)
  }

  async function confirmer(): Promise<void> {
    if (!cible) return
    setBusy(true)
    setErreur(null)
    try {
      await supprimer(cible.id)
      setCible(null)
      onDeleted(cible)
    } catch (caught) {
      setErreur(getErrorMessage(caught, 'Suppression impossible.'))
    } finally {
      setBusy(false)
    }
  }

  return { cible, busy, erreur, choisir, confirmer }
}

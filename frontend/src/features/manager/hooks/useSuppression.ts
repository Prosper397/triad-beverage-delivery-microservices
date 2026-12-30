import { useCallback, useState } from 'react'

import { useAction } from '@/hooks/useAction'

/** Suppression ou annulation en deux temps : choix de l'élément, puis confirmation. */
export function useSuppression<T extends { id: number }>(
  supprimer: (id: number) => Promise<void>,
  onDeleted: (cible: T) => void,
  messageSecours = 'Suppression impossible.',
) {
  const [cible, setCible] = useState<T | null>(null)
  const { enCours, erreur, executer, annuler } = useAction(messageSecours)

  const choisir = useCallback(
    (element: T | null): void => {
      setCible(element)
      annuler()
    },
    [annuler],
  )

  async function confirmer(): Promise<void> {
    if (!cible) return
    await executer(async () => {
      await supprimer(cible.id)
      setCible(null)
      onDeleted(cible)
    })
  }

  return { cible, busy: enCours, erreur, choisir, confirmer }
}

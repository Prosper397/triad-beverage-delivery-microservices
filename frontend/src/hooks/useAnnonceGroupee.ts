import { useEffect, useRef, useState } from 'react'

const STABILISATION_MS = 1_500
const INTERVALLE_MINIMAL_MS = 30_000

/**
 * Message destiné aux lecteurs d'écran quand des données se rafraîchissent seules.
 * La première valeur n'est pas annoncée, une rafale ne donne qu'une annonce, et
 * deux annonces sont toujours espacées de 30 secondes au moins.
 */
export function useAnnonceGroupee(message: string | null): string {
  const [annonce, setAnnonce] = useState('')
  const dernier = useRef<{ message: string; date: number } | null>(null)

  useEffect(() => {
    if (message === null || message === dernier.current?.message) return
    if (!dernier.current) {
      dernier.current = { message, date: 0 }
      return
    }
    const repos = dernier.current.date + INTERVALLE_MINIMAL_MS - Date.now()
    const minuteur = window.setTimeout(
      () => {
        dernier.current = { message, date: Date.now() }
        setAnnonce(message)
      },
      Math.max(STABILISATION_MS, repos),
    )
    return () => window.clearTimeout(minuteur)
  }, [message])

  return annonce
}

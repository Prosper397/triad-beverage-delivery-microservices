import { useCallback, useState } from 'react'

import type { Coordonnees, GeocodeResult, RoutePayload, RouteResult } from '@/types'

import { useAction } from './useAction'

/** Trajet vers un dépôt, depuis la position de l'utilisateur ou une adresse recherchée. */
export function useItineraire(calculer: (payload: RoutePayload) => Promise<RouteResult>) {
  const { enCours, erreur, executer, effacerErreur } = useAction('Impossible de calculer le trajet.')
  const [adresse, setAdresse] = useState<GeocodeResult | null>(null)
  const [trajet, setTrajet] = useState<RouteResult | null>(null)

  const effacer = useCallback(() => {
    setTrajet(null)
    effacerErreur()
  }, [effacerErreur])

  function choisirAdresse(resultat: GeocodeResult | null): void {
    setAdresse(resultat)
    setTrajet(null)
  }

  /** La position réelle est toujours préférée à l'adresse recherchée. */
  async function lancer(position: Coordonnees | null, depot: Coordonnees): Promise<void> {
    const origin = position ? { lat: position.latitude, lon: position.longitude } : adresse
    if (!origin) return
    setTrajet(null)
    await executer(async () => {
      setTrajet(
        await calculer({
          origin: { lat: origin.lat, lon: origin.lon },
          destination: { lat: depot.latitude, lon: depot.longitude },
        }),
      )
    })
  }

  return { adresse, choisirAdresse, trajet, enCours, erreur, lancer, effacer }
}

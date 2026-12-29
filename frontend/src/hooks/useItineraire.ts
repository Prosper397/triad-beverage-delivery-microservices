import { useCallback, useState } from 'react'

import type { Coordonnees, GeocodeResult, RoutePayload, RouteResult } from '@/types'

import { useAction } from './useAction'

/** Trajet vers un dépôt ou un client, depuis la position de l'utilisateur ou une adresse recherchée. */
export function useItineraire(
  calculer: (payload: RoutePayload, options: { signal: AbortSignal }) => Promise<RouteResult>,
) {
  const { enCours, erreur, executer, annuler } = useAction('Impossible de calculer le trajet.')
  const [adresse, setAdresse] = useState<GeocodeResult | null>(null)
  const [trajet, setTrajet] = useState<RouteResult | null>(null)

  /** Le trajet affiché ou en cours de calcul ne correspond plus au choix. */
  const effacer = useCallback(() => {
    setTrajet(null)
    annuler()
  }, [annuler])

  function choisirAdresse(resultat: GeocodeResult | null): void {
    setAdresse(resultat)
    effacer()
  }

  /** La position réelle est toujours préférée à l'adresse recherchée. */
  async function lancer(position: Coordonnees | null, arrivee: Coordonnees): Promise<void> {
    const origin = position ? { lat: position.latitude, lon: position.longitude } : adresse
    if (!origin) return
    setTrajet(null)
    await executer(async (signal) => {
      setTrajet(
        await calculer(
          {
            origin: { lat: origin.lat, lon: origin.lon },
            destination: { lat: arrivee.latitude, lon: arrivee.longitude },
          },
          { signal },
        ),
      )
    })
  }

  return { adresse, choisirAdresse, trajet, enCours, erreur, lancer, effacer }
}

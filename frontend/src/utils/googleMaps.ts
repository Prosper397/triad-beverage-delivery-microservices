/** Chargement unique du SDK Google Maps JavaScript, partagé par les cartes. */
const SCRIPT_ID = 'triad-google-maps-sdk'
const CALLBACK_NAME = '__triadGoogleMapsReady'

type GoogleMapsNamespace = typeof google.maps

let chargement: Promise<GoogleMapsNamespace> | null = null

/** Clé injectée au build par Vite (frontend/.env ou GOOGLE_MAPS_API_KEY racine). */
export function cleGoogleMaps(): string {
  return (import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim()
}

export function googleMapsConfigure(): boolean {
  return cleGoogleMaps().length > 0
}

interface PointCarte {
  latitude: number
  longitude: number
}

/** Lien Google Maps Directions, sans appel payant à la Directions API. */
export function lienItineraire(
  destination: PointCarte,
  origine?: PointCarte | null,
): string {
  const parametres = new URLSearchParams({
    api: '1',
    destination: `${destination.latitude},${destination.longitude}`,
    travelmode: 'driving',
  })
  if (origine) {
    parametres.set('origin', `${origine.latitude},${origine.longitude}`)
  }
  return `https://www.google.com/maps/dir/?${parametres.toString()}`
}

/** Lien de visite panoramique Street View pour un point donné. */
export function lienStreetView(point: PointCarte): string {
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${point.latitude},${point.longitude}`
}

/**
 * Charge le SDK une seule fois, même si plusieurs cartes sont montées.
 * Rejette si la clé est absente ou si le script ne peut pas être chargé :
 * les composants affichent alors leur carte schématique de secours.
 */
export function chargerGoogleMaps(): Promise<GoogleMapsNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Maps est indisponible hors navigateur.'))
  }

  if (window.google?.maps) {
    return Promise.resolve(window.google.maps)
  }

  if (chargement) return chargement

  const cle = cleGoogleMaps()
  if (!cle) {
    return Promise.reject(new Error('Clé Google Maps absente.'))
  }

  chargement = new Promise<GoogleMapsNamespace>((resolve, reject) => {
    let terminee = false

    function finaliser(erreur?: Error): void {
      if (terminee) return
      terminee = true
      if (erreur) {
        chargement = null
        reject(erreur)
        return
      }
      resolve(window.google!.maps)
    }

    function callback(): void {
      if (window.google?.maps) finaliser()
      else finaliser(new Error('Le SDK Google Maps ne s’est pas initialisé.'))
    }

    const fenetre = window as unknown as Record<string, unknown>
    fenetre[CALLBACK_NAME] = callback

    const script = document.createElement('script')
    script.id = SCRIPT_ID
    script.async = true
    script.defer = true
    script.src =
      'https://maps.googleapis.com/maps/api/js' +
      `?key=${encodeURIComponent(cle)}` +
      `&callback=${CALLBACK_NAME}` +
      '&language=fr&region=TG&loading=async'
    script.onerror = () => {
      script.remove()
      finaliser(new Error('Chargement du script Google Maps impossible.'))
    }
    // Certains navigateurs déclenchent onload avant le callback : on sécurise.
    script.onload = () => {
      if (window.google?.maps) finaliser()
    }

    document.head.appendChild(script)
  })

  return chargement
}

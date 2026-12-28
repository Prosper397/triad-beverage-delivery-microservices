/** Lecture de la position du navigateur, partagée par les espaces client et agent. */
export interface Coordonnees {
  latitude: number
  longitude: number
}

/** Erreur dont le message est destiné à l'utilisateur. */
export class PositionError extends Error {}

function messagePosition(code: number): string {
  if (code === 1) {
    return 'Accès à la position refusé. Autorisez la géolocalisation dans votre navigateur, puis réessayez.'
  }
  if (code === 2) return 'Position indisponible pour le moment. Réessayez dans un instant.'
  if (code === 3) return 'La géolocalisation a mis trop de temps à répondre. Réessayez.'
  return 'Impossible de lire votre position.'
}

export async function lirePosition(): Promise<Coordonnees> {
  if (!navigator.geolocation) {
    throw new PositionError('Géolocalisation indisponible sur ce navigateur.')
  }
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      (error) => reject(new PositionError(messagePosition(error.code))),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    )
  })
}

/** Lecture de la position du navigateur, partagée par les espaces client et agent. */
export interface Coordonnees {
  latitude: number
  longitude: number
}

function messagePosition(code: number): string {
  if (code === 1) {
    return 'Autorisation de géolocalisation refusée : autorisez l’accès dans votre navigateur.'
  }
  if (code === 2) return 'Position indisponible pour le moment.'
  if (code === 3) return 'La géolocalisation a mis trop de temps à répondre.'
  return 'Impossible de lire votre position.'
}

export async function lirePosition(): Promise<Coordonnees> {
  if (!navigator.geolocation) {
    throw new Error('Géolocalisation indisponible sur ce navigateur.')
  }
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      (error) => reject(new Error(messagePosition(error.code))),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    )
  })
}

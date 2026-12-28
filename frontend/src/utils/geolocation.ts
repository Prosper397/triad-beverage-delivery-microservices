/** Lecture de la position du navigateur, partagée par les espaces client et agent. */
export interface Coordonnees {
  latitude: number
  longitude: number
}

/** Erreur dont le message est destiné à l'utilisateur. */
export class PositionError extends Error {}

function messagePosition(code: number): string {
  if (code === 1) {
    return 'Nous n’avons pas accès à votre position. Autorisez-la dans les réglages de votre navigateur, puis réessayez.'
  }
  if (code === 2) return 'Position indisponible pour le moment. Réessayez dans un instant.'
  if (code === 3) return 'Votre position met du temps à arriver. Activez la localisation du téléphone, puis réessayez.'
  return 'Impossible de lire votre position.'
}

export async function lirePosition(): Promise<Coordonnees> {
  if (!navigator.geolocation) {
    throw new PositionError('Ce navigateur ne peut pas indiquer votre position. Essayez avec un autre.')
  }
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      (error) => reject(new PositionError(messagePosition(error.code))),
      // Toujours une position fraîche : l'utilisateur vient peut-être de se rapprocher.
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    )
  })
}

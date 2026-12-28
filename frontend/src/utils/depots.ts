import type { Coordonnees } from './geolocation'

const RAYON_TERRE_KM = 6371

/** Distance Haversine en km. L'API reste seule juge de la distance autorisée. */
export function distanceKm(a: Coordonnees, b: Coordonnees): number {
  const rad = (degres: number) => (degres * Math.PI) / 180
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(rad(b.longitude - a.longitude) / 2) ** 2
  return 2 * RAYON_TERRE_KM * Math.asin(Math.sqrt(h))
}

export function depotLePlusProche<T extends Coordonnees>(
  position: Coordonnees,
  depots: T[],
): T | null {
  return depots.reduce<T | null>(
    (proche, depot) =>
      !proche || distanceKm(position, depot) < distanceKm(position, proche)
        ? depot
        : proche,
    null,
  )
}

/** Dépôt présélectionné : le plus ancien, et non le premier par ordre alphabétique. */
export function depotParDefaut<T extends { id: number }>(depots: T[]): T | null {
  return depots.reduce<T | null>(
    (premier, depot) => (!premier || depot.id < premier.id ? depot : premier),
    null,
  )
}

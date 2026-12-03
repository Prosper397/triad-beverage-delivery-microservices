/**
 * Liens et fonds de carte OpenStreetMap.
 * OpenStreetMap est gratuit et ne demande ni clé API ni compte.
 */
export interface PointCarte {
  latitude: number
  longitude: number
}

/** URL des tuiles raster standard, avec attribution obligatoire. */
export const TUILE_OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const ATTRIBUTION_OSM =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

/** Lien vers la carte OpenStreetMap centrée sur un point. */
export function lienCarteOsm(point: PointCarte, zoom = 16): string {
  return (
    'https://www.openstreetmap.org/' +
    `?mlat=${point.latitude}&mlon=${point.longitude}` +
    `#map=${zoom}/${point.latitude}/${point.longitude}`
  )
}

/**
 * Lien d'itinéraire OpenStreetMap (moteur OSRM public), sans appel payant.
 * Sans point de départ, on ouvre simplement la carte sur la destination.
 */
export function lienItineraire(
  destination: PointCarte,
  origine?: PointCarte | null,
): string {
  if (!origine) return lienCarteOsm(destination)

  const route = `${origine.latitude},${origine.longitude};${destination.latitude},${destination.longitude}`
  return (
    'https://www.openstreetmap.org/directions' +
    `?engine=fossgis_osrm_car&route=${encodeURIComponent(route)}`
  )
}

/**
 * Lien vers l'imagerie de rue libre Mapillary, utilisée pour la visite 360°
 * à la place de Google Street View (pas de clé API, pas de facturation).
 */
export function lienVisite360(point: PointCarte): string {
  return (
    'https://www.mapillary.com/app/' +
    `?lat=${point.latitude}&lng=${point.longitude}&z=17`
  )
}

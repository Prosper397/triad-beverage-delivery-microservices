import type { Coordonnees, Depot, GeocodeResult } from '@/types'

export interface MapPosition {
  lat: number
  lng: number
}

export interface MapMarker {
  id: string
  position: MapPosition
  title: string
  /** Couleur du repère (vert dépôt par défaut). */
  couleur?: string
}

export function repereDepot({ id, nom, adresse, latitude, longitude }: Depot): MapMarker {
  return {
    id: `depot-${id}`,
    position: { lat: latitude, lng: longitude },
    title: adresse ? `${nom} — ${adresse}` : nom,
  }
}

/** Point de départ : la position de l'utilisateur, à défaut l'adresse recherchée. */
export function repereDepart(
  position: Coordonnees | null,
  adresse: GeocodeResult | null,
): MapMarker[] {
  if (position) {
    return [
      {
        id: 'ma-position',
        position: { lat: position.latitude, lng: position.longitude },
        title: 'Ma position',
        couleur: 'var(--color-info)',
      },
    ]
  }
  if (adresse) {
    return [
      {
        id: 'adresse-recherchee',
        position: { lat: adresse.lat, lng: adresse.lon },
        title: adresse.display_name,
        couleur: 'var(--carte-adresse)',
      },
    ]
  }
  return []
}

export interface Coordonnees {
  latitude: number
  longitude: number
}

export interface RoutePoint {
  lat: number
  lon: number
}

export interface GeocodeResult extends RoutePoint {
  display_name: string
}

export interface RouteGeometry {
  type: 'LineString'
  coordinates: Array<[number, number]>
}

export interface RouteResult {
  geometry: RouteGeometry
  /** Mètres. */
  distance: number
  /** Secondes. */
  duration: number
}

export interface RoutePayload {
  origin: RoutePoint
  destination: RoutePoint
}

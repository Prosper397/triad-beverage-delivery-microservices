import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { ExternalLink } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { ATTRIBUTION_OSM, TUILE_OSM } from '../../utils/openStreetMap'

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

export interface RouteGeometry {
  type: 'LineString'
  coordinates: Array<[number, number]>
}

interface OsmMapProps {
  markers: MapMarker[]
  center?: MapPosition
  zoom?: number
  heightClassName?: string
  /** Contenu affiché à la place de la carte si Leaflet ne peut pas démarrer. */
  fallback?: ReactNode
  directionsUrl?: string
  directionsLabel?: string
  /** Géométrie GeoJSON LineString ([lon, lat]) à tracer sur la carte. */
  routeGeometry?: RouteGeometry | null
}

/** Variables CSS : les repères suivent le thème sans être recréés. */
const COULEUR_DEPOT = 'var(--carte-depot)'

/** Repère SVG autonome : aucune image externe ni chemin d'asset à gérer. */
function iconeRepere(couleur: string): L.DivIcon {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44">' +
    `<path d="M17 0C7.6 0 0 7.6 0 17c0 12.8 17 27 17 27s17-14.2 17-27C34 7.6 26.4 0 17 0Z" fill="${couleur}"/>` +
    '<circle cx="17" cy="17" r="6" fill="var(--color-card)"/></svg>'
  return L.divIcon({
    className: '',
    html: svg,
    iconSize: [34, 44],
    iconAnchor: [17, 44],
  })
}

function centreParDefaut(
  markers: MapMarker[],
  center?: MapPosition,
): MapPosition {
  if (center) return center
  if (markers.length > 0) return markers[0].position
  // Lomé par défaut : la carte n'est jamais vide.
  return { lat: 6.1319, lng: 1.2228 }
}

/**
 * Carte OpenStreetMap (Leaflet) avec repères. Aucune clé API n'est nécessaire :
 * les tuiles publiques et l'attribution sont fournies par OpenStreetMap.
 */
export function OsmMap({
  markers,
  center: centre,
  zoom = 14,
  heightClassName = 'h-44',
  fallback = null,
  directionsUrl,
  directionsLabel = 'Ouvrir l’itinéraire sur OpenStreetMap',
  routeGeometry = null,
}: OsmMapProps) {
  const [echec, setEchec] = useState(false)
  // Un centre recréé à chaque rendu ne doit pas annuler les déplacements de l'utilisateur.
  const lat = centre?.lat
  const lng = centre?.lng
  const center = useMemo(
    () => (lat !== undefined && lng !== undefined ? { lat, lng } : undefined),
    [lat, lng],
  )
  const [tuilesIndisponibles, setTuilesIndisponibles] = useState(false)
  const conteneur = useRef<HTMLDivElement | null>(null)
  const carte = useRef<L.Map | null>(null)
  const reperes = useRef<L.Marker[]>([])
  const traceItineraire = useRef<L.Polyline | null>(null)

  useEffect(() => {
    const noeud = conteneur.current
    if (!noeud) return

    let instance: L.Map
    try {
      instance = L.map(noeud, {
        center: [6.1319, 1.2228],
        zoom,
        zoomControl: true,
        attributionControl: true,
      })
    } catch {
      // Hors du cycle de rendu : évite un setState synchrone dans l'effet.
      window.requestAnimationFrame(() => setEchec(true))
      return
    }

    const tuiles = L.tileLayer(TUILE_OSM, {
      maxZoom: 19,
      attribution: ATTRIBUTION_OSM,
    })
    tuiles.on('tileerror', () => setTuilesIndisponibles(true))
    tuiles.addTo(instance)
    carte.current = instance

    // La carte est souvent montée dans une carte repliée : on recalcule sa taille.
    const rafraichir = window.requestAnimationFrame(() => instance.invalidateSize())
    const observateur = new ResizeObserver(() => instance.invalidateSize())
    observateur.observe(noeud)

    return () => {
      window.cancelAnimationFrame(rafraichir)
      observateur.disconnect()
      traceItineraire.current?.remove()
      traceItineraire.current = null
      reperes.current.forEach((repere) => repere.remove())
      reperes.current = []
      instance.remove()
      carte.current = null
    }
  }, [zoom])

  useEffect(() => {
    const instance = carte.current
    if (!instance) return

    reperes.current.forEach((repere) => repere.remove())
    reperes.current = markers.map((marker) => {
      const bulle = document.createElement('span')
      bulle.textContent = marker.title
      return L.marker([marker.position.lat, marker.position.lng], {
        title: marker.title,
        icon: iconeRepere(marker.couleur ?? COULEUR_DEPOT),
      })
        .bindTooltip(bulle, { direction: 'top', offset: [0, -36] })
        .addTo(instance)
    })

    traceItineraire.current?.remove()
    traceItineraire.current = null
    if (routeGeometry?.type === 'LineString' && routeGeometry.coordinates.length > 1) {
      const points = routeGeometry.coordinates.map(
        ([lon, lat]) => [lat, lon] as [number, number],
      )
      traceItineraire.current = L.polyline(points, {
        color: 'var(--color-info)',
        weight: 5,
        opacity: 0.85,
      }).addTo(instance)
      instance.fitBounds(traceItineraire.current.getBounds(), {
        padding: [32, 32],
        maxZoom: 16,
      })
      return
    }

    const pointCentral = centreParDefaut(markers, center)
    if (markers.length <= 1) {
      instance.setView(
        [pointCentral.lat, pointCentral.lng],
        zoom,
        { animate: false },
      )
    } else {
      const limites = L.latLngBounds(
        markers.map((marker) => [marker.position.lat, marker.position.lng]),
      )
      instance.fitBounds(limites, { padding: [32, 32], maxZoom: zoom + 2 })
    }
  }, [markers, center, zoom, routeGeometry])

  const lien = directionsUrl ? (
    <a
      href={directionsUrl}
      target="_blank"
      rel="noreferrer"
      className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-700 underline underline-offset-2 sm:min-h-0"
    >
      {directionsLabel}
      <ExternalLink aria-hidden="true" className="size-4" />
    </a>
  ) : null

  if (echec) {
    return (
      <div>
        {fallback}
        <p className="text-sm text-warning">
          Carte OpenStreetMap indisponible : affichage schématique.
        </p>
        {lien}
      </div>
    )
  }

  return (
    <div>
      <div className="relative isolate z-0 overflow-hidden rounded-xl border border-line">
        <div
          ref={conteneur}
          role="region"
          aria-label="Carte OpenStreetMap"
          className={`${heightClassName} w-full bg-surface-sunken`}
        />
        {tuilesIndisponibles ? (
          <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-card/90 px-2 py-1 text-center text-xs text-warning">
            Fond de carte indisponible hors ligne : les repères restent affichés.
          </p>
        ) : null}
      </div>
      {lien}
    </div>
  )
}

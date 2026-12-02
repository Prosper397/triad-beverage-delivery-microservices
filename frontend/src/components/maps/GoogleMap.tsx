import { useEffect, useRef, useState, type ReactNode } from 'react'

import { chargerGoogleMaps, googleMapsConfigure } from '../../utils/googleMaps'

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

interface GoogleMapProps {
  markers: MapMarker[]
  center?: MapPosition
  zoom?: number
  heightClassName?: string
  /** Carte schématique affichée si la clé est absente ou le SDK en échec. */
  fallback: ReactNode
  directionsUrl?: string
  directionsLabel?: string
}

const COULEUR_DEPOT = '#145c45'

/** Repère SVG autonome, sans dépendance à une image externe. */
function iconeRepere(couleur: string): google.maps.Icon {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44">' +
    `<path d="M17 0C7.6 0 0 7.6 0 17c0 12.8 17 27 17 27s17-14.2 17-27C34 7.6 26.4 0 17 0Z" fill="${couleur}"/>` +
    '<circle cx="17" cy="17" r="6" fill="#ffffff"/></svg>'
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new google.maps.Size(34, 44),
    anchor: new google.maps.Point(17, 44),
  }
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
 * Carte Google Maps avec repères. Si la clé n'est pas configurée ou si le
 * SDK échoue, le composant rend la carte schématique fournie par l'appelant.
 */
export function GoogleMap({
  markers,
  center,
  zoom = 14,
  heightClassName = 'h-44',
  fallback,
  directionsUrl,
  directionsLabel = 'Ouvrir l’itinéraire dans Google Maps',
}: GoogleMapProps) {
  const [api, setApi] = useState<typeof google.maps | null>(null)
  const [erreurChargement, setErreurChargement] = useState(false)
  const conteneur = useRef<HTMLDivElement | null>(null)
  const carte = useRef<google.maps.Map | null>(null)
  const reperes = useRef<google.maps.Marker[]>([])

  useEffect(() => {
    if (!googleMapsConfigure()) return
    let annule = false
    chargerGoogleMaps()
      .then((namespace) => {
        if (!annule) setApi(namespace)
      })
      .catch(() => {
        if (!annule) setErreurChargement(true)
      })
    return () => {
      annule = true
    }
  }, [])

  useEffect(() => {
    if (!api || !conteneur.current) return

    const pointCentral = centreParDefaut(markers, center)
    if (!carte.current) {
      carte.current = new api.Map(conteneur.current, {
        center: pointCentral,
        zoom,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        clickableIcons: false,
      })
    }

    const instance = carte.current
    reperes.current.forEach((repere) => repere.setMap(null))
    reperes.current = markers.map(
      (marker) =>
        new api.Marker({
          map: instance,
          position: marker.position,
          title: marker.title,
          icon: iconeRepere(marker.couleur ?? COULEUR_DEPOT),
        }),
    )

    if (markers.length === 0) {
      instance.setCenter(pointCentral)
      instance.setZoom(zoom)
    } else if (markers.length === 1) {
      instance.setCenter(markers[0].position)
      instance.setZoom(zoom)
    } else {
      const limites = new api.LatLngBounds()
      markers.forEach((marker) => limites.extend(marker.position))
      instance.fitBounds(limites, 48)
    }
  }, [api, markers, center, zoom])

  useEffect(() => {
    const noeud = conteneur.current
    return () => {
      reperes.current.forEach((repere) => repere.setMap(null))
      reperes.current = []
      carte.current = null
      if (noeud) noeud.innerHTML = ''
    }
  }, [])

  const lien = directionsUrl ? (
    <a
      href={directionsUrl}
      target="_blank"
      rel="noreferrer"
      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 underline"
    >
      {directionsLabel} ↗
    </a>
  ) : null

  if (!googleMapsConfigure() || erreurChargement) {
    return (
      <div className="mt-3">
        {fallback}
        {erreurChargement ? (
          <p className="mt-2 text-[11px] text-amber-700">
            Carte Google Maps indisponible : affichage schématique.
          </p>
        ) : null}
        {lien}
      </div>
    )
  }

  return (
    <div className="mt-3">
      <div className="relative overflow-hidden rounded-xl border border-slate-200">
        <div
          ref={conteneur}
          role="region"
          aria-label="Carte Google Maps"
          className={`${heightClassName} w-full bg-slate-100`}
        />
        {!api ? (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] text-slate-500">
            Chargement de la carte…
          </p>
        ) : null}
      </div>
      {lien}
    </div>
  )
}

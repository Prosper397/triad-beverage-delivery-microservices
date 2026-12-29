import { lazy, Suspense } from 'react'

import { Skeleton } from '@/components/ui/Skeleton'
import { useProcheEcran } from '@/hooks/useProcheEcran'
import type { RouteGeometry } from '@/types'

import type { MapMarker, MapPosition } from './reperes'

export interface OsmMapProps {
  markers: MapMarker[]
  center?: MapPosition
  zoom?: number
  heightClassName?: string
  directionsUrl?: string
  directionsLabel?: string
  /** Géométrie GeoJSON LineString ([lon, lat]) à tracer sur la carte. */
  routeGeometry?: RouteGeometry | null
}

const CarteLeaflet = lazy(async () => ({
  default: (await import('./CarteLeaflet')).CarteLeaflet,
}))

/** Carte OpenStreetMap, téléchargée seulement quand elle approche de l'écran. */
export function OsmMap(props: OsmMapProps) {
  const { element, proche } = useProcheEcran<HTMLDivElement>()
  const attente = <Skeleton className={props.heightClassName ?? 'h-44'} />
  return (
    <div ref={element}>
      {proche ? (
        <Suspense fallback={attente}>
          <CarteLeaflet {...props} />
        </Suspense>
      ) : (
        attente
      )}
    </div>
  )
}

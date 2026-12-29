import { LocateFixed, Map as MapIcon, MapPinOff, Route } from 'lucide-react'
import { useMemo, useState } from 'react'

import { agentApiRoutes } from '@/api'
import { LegendeCarte } from '@/components/maps/LegendeCarte'
import { OsmMap } from '@/components/maps/OsmMap'
import { RechercheAdresse } from '@/components/maps/RechercheAdresse'
import { repereDepart, repereDepot } from '@/components/maps/reperes'
import { ResumeItineraire } from '@/components/maps/ResumeItineraire'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Select } from '@/components/ui/Field'
import { FormAlert } from '@/components/ui/FormAlert'
import { useAction } from '@/hooks/useAction'
import { useItineraire } from '@/hooks/useItineraire'
import type { Coordonnees, Depot } from '@/types'
import { depotLePlusProche, depotParDefaut, distanceKm } from '@/utils/depots'
import { formatDistance } from '@/utils/format'
import { lirePosition } from '@/utils/geolocation'

interface CartePanelProps {
  depots: Depot[]
  /** Dépôts des livraisons de l'agent, toujours affichés. */
  depotsLivraisons: Depot[]
  position: Coordonnees | null
  onPosition: (position: Coordonnees) => void
}

export function CartePanel({
  depots,
  depotsLivraisons,
  position,
  onPosition,
}: CartePanelProps) {
  const gps = useAction('Localisation impossible.')
  const itineraire = useItineraire(agentApiRoutes.route)
  const { adresse } = itineraire
  const [depotChoisi, setDepotChoisi] = useState<number | null>(null)

  const depot =
    depots.find((point) => point.id === depotChoisi) ??
    (position ? depotLePlusProche(position, depots) : null) ??
    depotParDefaut(depots)

  const reperes = useMemo(() => {
    // Seuls les dépôts utiles sont affichés, pour garder un zoom lisible.
    const affiches =
      depot && !depotsLivraisons.some((point) => point.id === depot.id)
        ? [...depotsLivraisons, depot]
        : depotsLivraisons
    return [...affiches.map(repereDepot), ...repereDepart(position, adresse)]
  }, [depotsLivraisons, depot, position, adresse])

  const meLocaliser = () =>
    gps.executer(async () => {
      onPosition(await lirePosition())
      itineraire.effacer()
    })

  const sansOrigine = !position && !adresse

  return (
    <Card id="carte">
      <CardHeader
        icon={MapIcon}
        title="Carte et trajet"
        action={
          <Button
            variant="secondary"
            size="sm"
            icon={LocateFixed}
            loading={gps.enCours}
            onClick={() => {
              void meLocaliser()
            }}
          >
            {gps.enCours ? 'Localisation…' : 'Me localiser'}
          </Button>
        }
      />
      <div className="mt-4 space-y-4">
        {gps.erreur ? (
          <FormAlert variant="error">{gps.erreur}</FormAlert>
        ) : null}

        {reperes.length === 0 ? (
          <EmptyState icon={MapPinOff} title="Aucun dépôt géolocalisé">
            Utilisez « Me localiser » pour afficher votre position.
          </EmptyState>
        ) : (
          <div className="space-y-2">
            <OsmMap
              markers={reperes}
              center={
                position ? { lat: position.latitude, lng: position.longitude } : undefined
              }
              zoom={14}
              heightClassName="h-72"
              routeGeometry={itineraire.trajet?.geometry ?? null}
            />
            <LegendeCarte />
          </div>
        )}

        <RechercheAdresse
          geocode={agentApiRoutes.geocode}
          onResultat={itineraire.choisirAdresse}
        />

        {depot ? (
          <Select
            label="Où allez-vous ?"
            value={depot.id}
            onChange={(event) => {
              setDepotChoisi(Number(event.target.value))
              itineraire.effacer()
            }}
          >
            {depots.map((point) => (
              <option key={point.id} value={point.id}>
                {point.nom}
                {position ? ` (${formatDistance(distanceKm(position, point))})` : ''}
              </option>
            ))}
          </Select>
        ) : null}

        <div>
          <Button
            variant="secondary"
            icon={Route}
            loading={itineraire.enCours}
            disabled={sansOrigine || !depot}
            onClick={() => {
              if (depot) void itineraire.lancer(position, depot)
            }}
            className="w-full"
          >
            Voir le trajet
          </Button>
          {sansOrigine ? (
            <p className="mt-2 text-center text-sm text-slate-600">
              Appuyez d’abord sur « Me localiser » ou recherchez une adresse.
            </p>
          ) : null}
        </div>
        {itineraire.erreur ? <FormAlert variant="error">{itineraire.erreur}</FormAlert> : null}
        {itineraire.trajet ? <ResumeItineraire itineraire={itineraire.trajet} /> : null}
      </div>
    </Card>
  )
}

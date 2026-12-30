import { LocateFixed, Map as MapIcon, MapPinOff, Route } from 'lucide-react'
import { useMemo, useState } from 'react'

import { agentApiRoutes } from '@/api'
import { LegendeCarte } from '@/components/maps/LegendeCarte'
import { OsmMap } from '@/components/maps/OsmMap'
import { RechercheAdresse } from '@/components/maps/RechercheAdresse'
import {
  repereClient,
  repereDepart,
  repereDepot,
  type ClientALivrer,
} from '@/components/maps/reperes'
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

const cleClient = ({ livraisonId }: ClientALivrer) => `client-${livraisonId}`
const cleDepot = ({ id }: Depot) => `depot-${id}`

interface CartePanelProps {
  depots: Depot[]
  /** Dépôts des livraisons de l'agent, toujours affichés. */
  depotsLivraisons: Depot[]
  /** Clients de la tournée, destinations proposées en premier. */
  clients: ClientALivrer[]
  position: Coordonnees | null
  onPosition: (position: Coordonnees) => void
}

export function CartePanel({
  depots,
  depotsLivraisons,
  clients,
  position,
  onPosition,
}: CartePanelProps) {
  const gps = useAction('Localisation impossible.')
  const itineraire = useItineraire(agentApiRoutes.route)
  const { adresse } = itineraire
  const [choix, setChoix] = useState<string | null>(null)
  /** Destination du trajet affiché : il disparaît si la destination change. */
  const [trajetVers, setTrajetVers] = useState<string | null>(null)

  const clientChoisi = clients.find((client) => cleClient(client) === choix)
  const depotChoisi = depots.find((point) => cleDepot(point) === choix)
  // Sans choix : le premier client de la tournée, sinon un dépôt.
  const client = clientChoisi ?? (depotChoisi ? null : clients[0]) ?? null
  const depot =
    depotChoisi ?? (position ? depotLePlusProche(position, depots) : null) ?? depotParDefaut(depots)
  const destination = client ?? depot
  const cle = client ? cleClient(client) : depot ? cleDepot(depot) : null
  const trajet = trajetVers === cle ? itineraire.trajet : null

  const distance = (point: Coordonnees) =>
    position ? ` (${formatDistance(distanceKm(position, point))})` : ''

  const reperes = useMemo(() => {
    // Seuls les dépôts utiles sont affichés, pour garder un zoom lisible.
    const affiches =
      depot && !depotsLivraisons.some((point) => point.id === depot.id)
        ? [...depotsLivraisons, depot]
        : depotsLivraisons
    return [
      ...affiches.map(repereDepot),
      ...clients.map(repereClient),
      ...repereDepart(position, adresse),
    ]
  }, [depotsLivraisons, clients, depot, position, adresse])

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
        {gps.erreur ? <FormAlert variant="error">{gps.erreur}</FormAlert> : null}

        {reperes.length === 0 ? (
          <EmptyState icon={MapPinOff} title="Aucun point à afficher">
            Utilisez « Me localiser » pour afficher votre position.
          </EmptyState>
        ) : (
          <div className="space-y-2">
            <OsmMap
              markers={reperes}
              center={position ? { lat: position.latitude, lng: position.longitude } : undefined}
              zoom={14}
              heightClassName="h-72"
              routeGeometry={trajet?.geometry ?? null}
            />
            <LegendeCarte avecClients />
          </div>
        )}

        <RechercheAdresse geocode={agentApiRoutes.geocode} onResultat={itineraire.choisirAdresse} />

        {cle ? (
          <Select
            label="Où allez-vous ?"
            value={cle}
            onChange={(event) => {
              setChoix(event.target.value)
              itineraire.effacer()
            }}
          >
            {clients.length > 0 ? (
              <optgroup label="Clients de ma tournée">
                {clients.map((point) => (
                  <option key={point.livraisonId} value={cleClient(point)}>
                    Client de la commande #{point.livraisonId}
                    {distance(point)}
                  </option>
                ))}
              </optgroup>
            ) : null}
            <optgroup label="Points de dépôt">
              {depots.map((point) => (
                <option key={point.id} value={cleDepot(point)}>
                  {point.nom}
                  {distance(point)}
                </option>
              ))}
            </optgroup>
          </Select>
        ) : null}

        <div>
          <Button
            variant="secondary"
            icon={Route}
            loading={itineraire.enCours}
            disabled={sansOrigine || !destination}
            onClick={() => {
              if (!destination) return
              setTrajetVers(cle)
              void itineraire.lancer(position, destination)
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
        {trajet ? <ResumeItineraire itineraire={trajet} /> : null}
      </div>
    </Card>
  )
}

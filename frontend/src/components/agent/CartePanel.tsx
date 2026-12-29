import { LocateFixed, Map as MapIcon, MapPinOff, Route } from 'lucide-react'
import { useMemo, useState } from 'react'

import { agentApiRoutes, type PointDepot, type RouteResult } from '../../api/agent'
import { getErrorMessage } from '../../api/errors'
import { depotLePlusProche, depotParDefaut, distanceKm } from '../../utils/depots'
import { formatDistance } from '../../utils/format'
import { lirePosition, type Coordonnees } from '../../utils/geolocation'
import { FormAlert } from '../FormAlert'
import { LegendeCarte } from '../maps/LegendeCarte'
import { OsmMap, type MapMarker } from '../maps/OsmMap'
import { RechercheAdresse, type AdresseTrouvee } from '../maps/RechercheAdresse'
import { ResumeItineraire } from '../maps/ResumeItineraire'
import { Button } from '../ui/Button'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { Select } from '../ui/Field'

interface CartePanelProps {
  depots: PointDepot[]
  /** Dépôts des livraisons de l'agent, toujours affichés. */
  depotsLivraisons: PointDepot[]
  position: Coordonnees | null
  onPosition: (position: Coordonnees) => void
}

export function CartePanel({
  depots,
  depotsLivraisons,
  position,
  onPosition,
}: CartePanelProps) {
  const [localisation, setLocalisation] = useState(false)
  const [localisationErreur, setLocalisationErreur] = useState<string | null>(null)
  const [adresse, setAdresse] = useState<AdresseTrouvee | null>(null)
  const [depotChoisi, setDepotChoisi] = useState<number | null>(null)
  const [itineraire, setItineraire] = useState<RouteResult | null>(null)
  const [itineraireEnCours, setItineraireEnCours] = useState(false)
  const [itineraireErreur, setItineraireErreur] = useState<string | null>(null)

  const depot =
    depots.find((point) => point.id === depotChoisi) ??
    (position ? depotLePlusProche(position, depots) : null) ??
    depotParDefaut(depots)

  const reperes = useMemo<MapMarker[]>(() => {
    // Seuls les dépôts utiles sont affichés, pour garder un zoom lisible.
    const affiches =
      depot && !depotsLivraisons.some((point) => point.id === depot.id)
        ? [...depotsLivraisons, depot]
        : depotsLivraisons
    const liste: MapMarker[] = affiches.map((point) => ({
      id: `depot-${point.id}`,
      position: { lat: point.latitude, lng: point.longitude },
      title: point.adresse ? `${point.nom} — ${point.adresse}` : point.nom,
    }))
    if (position) {
      liste.push({
        id: 'ma-position',
        position: { lat: position.latitude, lng: position.longitude },
        title: 'Ma position',
        couleur: 'var(--color-info)',
      })
    } else if (adresse) {
      liste.push({
        id: 'adresse-recherchee',
        position: { lat: adresse.lat, lng: adresse.lon },
        title: adresse.display_name,
        couleur: 'var(--carte-adresse)',
      })
    }
    return liste
  }, [depotsLivraisons, depot, position, adresse])

  async function meLocaliser(): Promise<void> {
    setLocalisation(true)
    setLocalisationErreur(null)
    try {
      onPosition(await lirePosition())
      setItineraire(null)
    } catch (erreur) {
      setLocalisationErreur(getErrorMessage(erreur, 'Localisation impossible.'))
    } finally {
      setLocalisation(false)
    }
  }

  async function calculerItineraire(): Promise<void> {
    const origine = position
      ? { lat: position.latitude, lon: position.longitude }
      : adresse
        ? { lat: adresse.lat, lon: adresse.lon }
        : null
    if (!depot || !origine) return
    setItineraireEnCours(true)
    setItineraireErreur(null)
    setItineraire(null)
    try {
      setItineraire(
        await agentApiRoutes.route({
          origin: origine,
          destination: { lat: depot.latitude, lon: depot.longitude },
        }),
      )
    } catch (erreur) {
      setItineraireErreur(getErrorMessage(erreur, 'Impossible de calculer le trajet.'))
    } finally {
      setItineraireEnCours(false)
    }
  }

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
            loading={localisation}
            onClick={() => {
              void meLocaliser()
            }}
          >
            {localisation ? 'Localisation…' : 'Me localiser'}
          </Button>
        }
      />
      <div className="mt-4 space-y-4">
        {localisationErreur ? (
          <FormAlert variant="error">{localisationErreur}</FormAlert>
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
              routeGeometry={itineraire?.geometry ?? null}
            />
            <LegendeCarte />
          </div>
        )}

        <RechercheAdresse
          geocode={agentApiRoutes.geocode}
          onResultat={(resultat) => {
            setAdresse(resultat)
            setItineraire(null)
          }}
        />

        {depot ? (
          <Select
            label="Où allez-vous ?"
            value={depot.id}
            onChange={(event) => {
              setDepotChoisi(Number(event.target.value))
              setItineraire(null)
              setItineraireErreur(null)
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
            loading={itineraireEnCours}
            disabled={sansOrigine || !depot}
            onClick={() => {
              void calculerItineraire()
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
        {itineraireErreur ? <FormAlert variant="error">{itineraireErreur}</FormAlert> : null}
        {itineraire ? <ResumeItineraire itineraire={itineraire} /> : null}
      </div>
    </Card>
  )
}

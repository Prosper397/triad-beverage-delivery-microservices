import { CircleCheck, LocateFixed, MapPin, Navigation, Route } from 'lucide-react'
import { useId, useMemo, useState } from 'react'

import {
  clientApiRoutes,
  type CommandeCreee,
  type PointDepot,
  type RouteResult,
} from '../../api/client'
import { getErrorMessage } from '../../api/errors'
import type { ApiResource } from '../../hooks/useApiResource'
import { depotLePlusProche, depotParDefaut, distanceKm } from '../../utils/depots'
import { formatDistance, formatFcfa } from '../../utils/format'
import { lirePosition } from '../../utils/geolocation'
import { lienItineraire } from '../../utils/openStreetMap'
import { FormAlert } from '../FormAlert'
import { LegendeCarte } from '../maps/LegendeCarte'
import { OsmMap, type MapMarker } from '../maps/OsmMap'
import { RechercheAdresse, type AdresseTrouvee } from '../maps/RechercheAdresse'
import { ResumeItineraire } from '../maps/ResumeItineraire'
import { RetryError } from '../RetryError'
import { Button } from '../ui/Button'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { Select } from '../ui/Field'
import { Skeleton } from '../ui/Skeleton'
import { useToast } from '../ui/toastContext'
import type { LignePanier } from './PanierCard'

interface PositionVerifiee {
  depotId: number
  latitude: number
  longitude: number
  distanceKm: number
  distanceMaxKm: number
  autorise: boolean
}

interface LivraisonPanelProps {
  depots: ApiResource<PointDepot[]>
  lignes: LignePanier[]
  total: number
  onCommandePassee: () => void
}

/** Choix du dépôt, vérification de la position et validation de la commande. */
export function LivraisonPanel({
  depots,
  lignes,
  total,
  onCommandePassee,
}: LivraisonPanelProps) {
  const toast = useToast()
  const raisonId = useId()

  const [depotChoisi, setDepotChoisi] = useState<number | null>(null)
  const [position, setPosition] = useState<PositionVerifiee | null>(null)
  const [verification, setVerification] = useState<'position' | 'proche' | null>(null)
  const [positionErreur, setPositionErreur] = useState<string | null>(null)
  const [adresse, setAdresse] = useState<AdresseTrouvee | null>(null)
  const [itineraire, setItineraire] = useState<RouteResult | null>(null)
  const [itineraireEnCours, setItineraireEnCours] = useState(false)
  const [itineraireErreur, setItineraireErreur] = useState<string | null>(null)
  const [commandeEnCours, setCommandeEnCours] = useState(false)
  const [commandeErreur, setCommandeErreur] = useState<string | null>(null)
  const [derniereCommande, setDerniereCommande] = useState<CommandeCreee | null>(null)

  const listeDepots = depots.data ?? []
  const depot =
    listeDepots.find((point) => point.id === depotChoisi) ?? depotParDefaut(listeDepots)
  // La vérification ne vaut que pour le dépôt contre lequel elle a été faite.
  const positionCourante = depot && position?.depotId === depot.id ? position : null
  const positionValide = positionCourante?.autorise ?? false
  const plusProche = position ? depotLePlusProche(position, listeDepots) : null

  const reperes = useMemo<MapMarker[]>(() => {
    if (!depot) return []
    const liste: MapMarker[] = [
      {
        id: `depot-${depot.id}`,
        position: { lat: depot.latitude, lng: depot.longitude },
        title: depot.adresse ? `${depot.nom} — ${depot.adresse}` : depot.nom,
      },
    ]
    if (positionCourante) {
      liste.push({
        id: 'ma-position',
        position: { lat: positionCourante.latitude, lng: positionCourante.longitude },
        title: 'Ma position',
        couleur: '#2563eb',
      })
    } else if (adresse) {
      liste.push({
        id: 'adresse-recherchee',
        position: { lat: adresse.lat, lng: adresse.lon },
        title: adresse.display_name,
        couleur: '#f28c28',
      })
    }
    return liste
  }, [depot, positionCourante, adresse])

  function choisirDepot(id: number): void {
    setDepotChoisi(id)
    setPositionErreur(null)
    setItineraire(null)
    setItineraireErreur(null)
  }

  async function verifierPosition(mode: 'position' | 'proche'): Promise<void> {
    if (!depot) return
    setVerification(mode)
    setPositionErreur(null)
    try {
      const coordonnees = await lirePosition()
      const cible =
        (mode === 'proche' ? depotLePlusProche(coordonnees, listeDepots) : null) ?? depot
      if (cible.id !== depot.id) choisirDepot(cible.id)
      const resultat = await clientApiRoutes.distanceCheck({
        point_depot_id: cible.id,
        ...coordonnees,
      })
      setPosition({
        depotId: cible.id,
        ...coordonnees,
        distanceKm: resultat.distance_km,
        distanceMaxKm: resultat.distance_max_km,
        autorise: resultat.autorise,
      })
    } catch (erreur) {
      setPosition(null)
      setPositionErreur(getErrorMessage(erreur, 'Vérification de position impossible.'))
    } finally {
      setVerification(null)
    }
  }

  async function calculerItineraire(): Promise<void> {
    const origine = positionCourante
      ? { lat: positionCourante.latitude, lon: positionCourante.longitude }
      : adresse
        ? { lat: adresse.lat, lon: adresse.lon }
        : null
    if (!depot || !origine) return
    setItineraireEnCours(true)
    setItineraireErreur(null)
    setItineraire(null)
    try {
      setItineraire(
        await clientApiRoutes.route({
          origin: origine,
          destination: { lat: depot.latitude, lon: depot.longitude },
        }),
      )
    } catch (erreur) {
      setItineraireErreur(getErrorMessage(erreur, 'Calcul d’itinéraire impossible.'))
    } finally {
      setItineraireEnCours(false)
    }
  }

  async function passerCommande(): Promise<void> {
    if (!depot || !positionCourante || !positionValide || lignes.length === 0) return
    setCommandeEnCours(true)
    setCommandeErreur(null)
    setDerniereCommande(null)
    try {
      const resultat = await clientApiRoutes.creerCommande({
        point_depot_id: depot.id,
        latitude: positionCourante.latitude,
        longitude: positionCourante.longitude,
        lignes: lignes.map(({ produit, quantite }) => ({ produit_id: produit.id, quantite })),
      })
      setDerniereCommande(resultat)
      toast(`Commande #${resultat.id} enregistrée`)
      onCommandePassee()
    } catch (erreur) {
      setCommandeErreur(getErrorMessage(erreur, 'Commande impossible.'))
    } finally {
      setCommandeEnCours(false)
    }
  }

  const raisonBlocage =
    lignes.length === 0
      ? 'Ajoutez au moins une boisson à votre panier.'
      : !positionCourante
        ? 'Vérifiez votre position pour pouvoir valider.'
        : !positionValide
          ? 'Vous êtes trop loin du dépôt choisi.'
          : null

  return (
    <Card id="livraison">
      <CardHeader
        icon={MapPin}
        title="Point de livraison"
        subtitle="La commande se valide à proximité du dépôt"
      />
      <div className="mt-4">
        {depots.error && !depots.data ? (
          <RetryError
            message={depots.error}
            onRetry={() => {
              void depots.reload()
            }}
          />
        ) : !depots.data ? (
          <div role="status" aria-label="Chargement des dépôts" className="space-y-3">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-56 w-full" />
          </div>
        ) : !depot ? (
          <EmptyState icon={MapPin} title="Aucun point de dépôt disponible" />
        ) : (
          <div className="space-y-4">
            <div>
              <Select
                label="Dépôt"
                value={depot.id}
                onChange={(event) => choisirDepot(Number(event.target.value))}
                hint={depot.adresse}
              >
                {listeDepots.map((point) => (
                  <option key={point.id} value={point.id}>
                    {point.nom}
                    {position ? ` (${formatDistance(distanceKm(position, point))})` : ''}
                  </option>
                ))}
              </Select>
              <Button
                variant="ghost"
                size="sm"
                icon={LocateFixed}
                loading={verification === 'proche'}
                disabled={verification !== null}
                onClick={() => {
                  void verifierPosition('proche')
                }}
                className="mt-1"
              >
                Choisir le dépôt le plus proche
              </Button>
            </div>

            <RechercheAdresse
              geocode={clientApiRoutes.geocode}
              onResultat={(resultat) => {
                setAdresse(resultat)
                setItineraire(null)
              }}
            />

            <div className="space-y-2">
              <OsmMap
                markers={reperes}
                zoom={15}
                heightClassName="h-60"
                directionsUrl={lienItineraire(depot, positionCourante)}
                directionsLabel="Ouvrir dans OpenStreetMap"
                routeGeometry={itineraire?.geometry ?? null}
              />
              <LegendeCarte />
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              <Button
                variant={positionValide ? 'secondary' : 'primary'}
                icon={Navigation}
                loading={verification === 'position'}
                disabled={verification !== null}
                onClick={() => {
                  void verifierPosition('position')
                }}
              >
                Vérifier ma position
              </Button>
              <Button
                variant="secondary"
                icon={Route}
                loading={itineraireEnCours}
                disabled={!positionCourante && !adresse}
                onClick={() => {
                  void calculerItineraire()
                }}
              >
                Calculer l’itinéraire
              </Button>
            </div>

            {itineraireErreur ? <FormAlert variant="error">{itineraireErreur}</FormAlert> : null}
            {itineraire ? <ResumeItineraire itineraire={itineraire} /> : null}
            {positionErreur ? <FormAlert variant="error">{positionErreur}</FormAlert> : null}

            {positionCourante ? (
              positionValide ? (
                <FormAlert variant="success">
                  Position vérifiée : vous êtes à {formatDistance(positionCourante.distanceKm)} du
                  dépôt (maximum {formatDistance(positionCourante.distanceMaxKm)}).
                </FormAlert>
              ) : (
                <FormAlert variant="error">
                  <p>
                    Vous êtes à {formatDistance(positionCourante.distanceKm)} du dépôt. Le maximum
                    est de {formatDistance(positionCourante.distanceMaxKm)}.
                  </p>
                  {plusProche && plusProche.id !== depot.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        void verifierPosition('proche')
                      }}
                      className="mt-1 text-left font-semibold underline"
                    >
                      Choisir {plusProche.nom}, à{' '}
                      {formatDistance(distanceKm(positionCourante, plusProche))}
                    </button>
                  ) : (
                    <p className="mt-1">C’est déjà le dépôt le plus proche de vous.</p>
                  )}
                </FormAlert>
              )
            ) : null}

            <div className="border-t border-line pt-4">
              {commandeErreur ? (
                <div className="mb-3">
                  <FormAlert variant="error">{commandeErreur}</FormAlert>
                </div>
              ) : null}
              {derniereCommande ? (
                <div className="mb-3">
                  <FormAlert variant="success">
                    <strong>Commande #{derniereCommande.id} enregistrée</strong> —{' '}
                    {formatFcfa(derniereCommande.montant_total)}. Suivez son statut dans « Mes
                    commandes ».
                  </FormAlert>
                </div>
              ) : null}
              {lignes.length > 0 ? (
                <p className="mb-3 flex items-center justify-between text-sm text-slate-700">
                  Total à payer
                  <strong className="font-display text-lg text-slate-900">
                    {formatFcfa(total)}
                  </strong>
                </p>
              ) : null}
              <Button
                variant="accent"
                size="lg"
                icon={CircleCheck}
                loading={commandeEnCours}
                disabled={raisonBlocage !== null}
                aria-describedby={raisonBlocage ? raisonId : undefined}
                onClick={() => {
                  void passerCommande()
                }}
                className="w-full"
              >
                {commandeEnCours ? 'Envoi en cours…' : 'Valider la commande'}
              </Button>
              {raisonBlocage ? (
                <p id={raisonId} className="mt-2 text-center text-sm text-slate-600">
                  {raisonBlocage}
                </p>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}

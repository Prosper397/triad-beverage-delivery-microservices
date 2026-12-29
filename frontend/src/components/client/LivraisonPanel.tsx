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
import { Montant } from '../ui/Montant'

export interface PositionVerifiee {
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
  depotChoisi: number | null
  onDepotChoisi: (id: number) => void
  /** Dernière position vérifiée, valable pour un seul dépôt. */
  position: PositionVerifiee | null
  onPosition: (position: PositionVerifiee | null) => void
  onCommandePassee: () => void
}

/** Choix du dépôt, vérification de la position et validation de la commande. */
export function LivraisonPanel({
  depots,
  lignes,
  total,
  depotChoisi,
  onDepotChoisi,
  position,
  onPosition,
  onCommandePassee,
}: LivraisonPanelProps) {
  const toast = useToast()
  const raisonId = useId()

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
  // Ne proposer un autre dépôt que s'il permet vraiment de commander.
  const alternative =
    position &&
    plusProche &&
    plusProche.id !== depot?.id &&
    distanceKm(position, plusProche) <= position.distanceMaxKm
      ? plusProche
      : null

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
  }, [depot, positionCourante, adresse])

  function choisirDepot(id: number): void {
    onDepotChoisi(id)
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
      onPosition({
        depotId: cible.id,
        ...coordonnees,
        distanceKm: resultat.distance_km,
        distanceMaxKm: resultat.distance_max_km,
        autorise: resultat.autorise,
      })
    } catch (erreur) {
      onPosition(null)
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
      setItineraireErreur(getErrorMessage(erreur, 'Impossible de calculer le trajet.'))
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
      setCommandeErreur(getErrorMessage(erreur, 'La commande n’a pas pu être envoyée. Réessayez.'))
    } finally {
      setCommandeEnCours(false)
    }
  }

  const raisonBlocage =
    lignes.length === 0
      ? 'Ajoutez d’abord une boisson à votre panier.'
      : !positionCourante
        ? 'Appuyez d’abord sur « Vérifier ma position ».'
        : !positionValide
          ? 'Vous êtes trop loin du point de dépôt choisi.'
          : null

  return (
    <Card id="livraison">
      <CardHeader
        icon={MapPin}
        title="Point de dépôt"
        subtitle="L’endroit où votre commande est préparée et remise"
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
                label="Choisissez votre point de dépôt"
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
                Trouver le plus proche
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
                Voir le trajet
              </Button>
            </div>
            {!positionCourante && !adresse ? (
              <p className="text-center text-sm text-slate-600">
                Pour voir le trajet, vérifiez votre position ou recherchez une adresse.
              </p>
            ) : null}

            {itineraireErreur ? <FormAlert variant="error">{itineraireErreur}</FormAlert> : null}
            {itineraire ? <ResumeItineraire itineraire={itineraire} /> : null}
            {positionErreur ? <FormAlert variant="error">{positionErreur}</FormAlert> : null}

            {positionCourante ? (
              positionValide ? (
                <FormAlert variant="success">
                  C’est bon ! Vous êtes à {formatDistance(positionCourante.distanceKm)} du point
                  de dépôt. Vous pouvez valider votre commande.
                </FormAlert>
              ) : (
                <FormAlert variant="error">
                  <p>
                    Vous êtes à {formatDistance(positionCourante.distanceKm)} du point de dépôt.
                    Pour commander, il faut être à {formatDistance(positionCourante.distanceMaxKm)}{' '}
                    au maximum.{' '}
                    {alternative
                      ? 'Rapprochez-vous ou choisissez un point plus proche :'
                      : `Aucun point de dépôt n’est assez près de vous. Rapprochez-vous de ${(plusProche ?? depot).nom}, puis vérifiez à nouveau.`}
                  </p>
                  {alternative ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={MapPin}
                      loading={verification === 'proche'}
                      onClick={() => {
                        void verifierPosition('proche')
                      }}
                      className="mt-2"
                    >
                      Choisir {alternative.nom} (
                      {formatDistance(distanceKm(positionCourante, alternative))})
                    </Button>
                  ) : null}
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
                  <strong>
                    <Montant valeur={total} className="text-2xl text-slate-900" />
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

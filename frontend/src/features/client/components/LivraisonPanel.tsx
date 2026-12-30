import { CircleCheck, LocateFixed, MapPin, Navigation, Route } from 'lucide-react'
import { useId, useMemo } from 'react'

import { clientApiRoutes } from '@/api'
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
import { Montant } from '@/components/ui/Montant'
import { ResourceView } from '@/components/ui/ResourceView'
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton'
import type { ApiResource } from '@/hooks/useApiResource'
import { useItineraire } from '@/hooks/useItineraire'
import type { Depot, LignePanier } from '@/types'
import { distanceKm } from '@/utils/depots'
import { formatDistance, formatFcfa } from '@/utils/format'
import { lienItineraire } from '@/utils/openStreetMap'

import { useCommande, type PositionVerifiee } from '../hooks/useCommande'

interface LivraisonPanelProps {
  depots: ApiResource<Depot[]>
  lignes: LignePanier[]
  total: number
  depotChoisi: number | null
  onDepotChoisi: (id: number) => void
  /** Dernière position vérifiée, valable pour un seul dépôt. */
  position: PositionVerifiee | null
  onPosition: (position: PositionVerifiee | null) => void
  onCommandePassee: () => void
  stockDepasse: boolean
  onRefus: () => void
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
  stockDepasse,
  onRefus,
}: LivraisonPanelProps) {
  const raisonId = useId()
  const itineraire = useItineraire(clientApiRoutes.route)
  const listeDepots = depots.data ?? []
  const {
    depot,
    choisirDepot,
    verification,
    verifierPosition,
    positionErreur,
    positionCourante,
    plusProche,
    alternative,
    passerCommande,
    envoiEnCours,
    envoiErreur,
    derniereCommande,
    raisonBlocage,
  } = useCommande({
    depots: listeDepots,
    lignes,
    depotChoisi,
    onDepotChoisi: (id) => {
      onDepotChoisi(id)
      itineraire.effacer()
    },
    position,
    onPosition,
    onCommandePassee,
    stockDepasse,
    onRefus,
  })
  const { adresse } = itineraire
  const positionValide = positionCourante?.autorise ?? false

  const reperes = useMemo(
    () => (depot ? [repereDepot(depot), ...repereDepart(positionCourante, adresse)] : []),
    [depot, positionCourante, adresse],
  )

  return (
    <Card id="livraison">
      <CardHeader
        icon={MapPin}
        title="Point de dépôt"
        subtitle="Votre commande y est préparée, puis livrée à votre position"
      />
      <div className="mt-4">
        <ResourceView
          resource={depots}
          skeleton={
            <SkeletonGroup label="Chargement des points de dépôt" className="space-y-4">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-11" />
              <Skeleton className="h-11" />
              <Skeleton className="h-60" />
              <Skeleton className="h-11" />
            </SkeletonGroup>
          }
        >
          {() =>
            !depot ? (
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
                  onResultat={itineraire.choisirAdresse}
                />

                <div className="space-y-2">
                  <OsmMap
                    markers={reperes}
                    zoom={15}
                    heightClassName="h-60"
                    directionsUrl={lienItineraire(depot, positionCourante)}
                    directionsLabel="Ouvrir dans OpenStreetMap"
                    routeGeometry={itineraire.trajet?.geometry ?? null}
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
                    loading={itineraire.enCours}
                    disabled={!positionCourante && !adresse}
                    onClick={() => {
                      void itineraire.lancer(positionCourante, depot)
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

                {itineraire.erreur ? (
                  <FormAlert variant="error">{itineraire.erreur}</FormAlert>
                ) : null}
                {itineraire.trajet ? <ResumeItineraire itineraire={itineraire.trajet} /> : null}
                {positionErreur ? <FormAlert variant="error">{positionErreur}</FormAlert> : null}

                {positionCourante ? (
                  positionValide ? (
                    <FormAlert variant="success">
                      C’est bon ! Vous êtes dans la zone de livraison, à{' '}
                      {formatDistance(positionCourante.distanceKm)} du point de dépôt. Votre
                      commande sera livrée à votre position actuelle.
                    </FormAlert>
                  ) : (
                    <FormAlert variant="error">
                      <p>
                        Vous êtes à {formatDistance(positionCourante.distanceKm)} du point de dépôt.
                        Nous livrons jusqu’à {formatDistance(positionCourante.distanceMaxKm)} autour
                        de ce point.{' '}
                        {alternative
                          ? 'Un autre point de dépôt peut vous livrer :'
                          : `Aucun point de dépôt ne livre à votre position. Le plus proche est ${(plusProche ?? depot).nom}.`}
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
                  {envoiErreur ? (
                    <div className="mb-3">
                      <FormAlert variant="error">{envoiErreur}</FormAlert>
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
                    loading={envoiEnCours}
                    disabled={raisonBlocage !== null}
                    aria-describedby={raisonBlocage ? raisonId : undefined}
                    onClick={() => {
                      void passerCommande()
                    }}
                    className="w-full"
                  >
                    {envoiEnCours ? 'Envoi en cours…' : 'Valider la commande'}
                  </Button>
                  {raisonBlocage ? (
                    <p id={raisonId} className="mt-2 text-center text-sm text-slate-600">
                      {raisonBlocage}
                    </p>
                  ) : null}
                </div>
              </div>
            )
          }
        </ResourceView>
      </div>
    </Card>
  )
}

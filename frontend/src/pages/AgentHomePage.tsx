import { useCallback, useMemo, useState } from 'react'

import { agentApiRoutes, type GeocodeResult, type Livraison, type RouteResult } from '../api/agent'
import { getErrorMessage } from '../api/errors'
import { ROLE_LABEL } from '../auth/roles'
import { useAuth } from '../auth/useAuth'
import { AgentObjectifsCard } from '../components/agent/AgentObjectifsCard'
import { LivraisonCard } from '../components/agent/LivraisonCard'
import { VenteForm } from '../components/agent/VenteForm'
import { FormAlert } from '../components/FormAlert'
import { OsmMap, type MapMarker } from '../components/maps/OsmMap'
import { RetryError } from '../components/RetryError'
import { useApiResource } from '../hooks/useApiResource'
import { depotLePlusProche, depotParDefaut } from '../utils/depots'
import { lirePosition, type Coordonnees } from '../utils/geolocation'
import { formatDateTime, formatFcfa } from '../utils/format'

const CARD = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm'

export function AgentHomePage() {
  const { signOut } = useAuth()

  const profil = useApiResource(agentApiRoutes.me)
  const objectifs = useApiResource(agentApiRoutes.objectifs)
  const tournee = useApiResource(agentApiRoutes.tournee)
  const disponibles = useApiResource(agentApiRoutes.disponibles)
  const terminees = useApiResource(agentApiRoutes.terminees)
  const ventes = useApiResource(agentApiRoutes.mesVentes)
  const produits = useApiResource(agentApiRoutes.produits)
  const listeDepots = useApiResource(agentApiRoutes.pointsDepot)

  const [actionEnCours, setActionEnCours] = useState<number | null>(null)
  const [actionErreur, setActionErreur] = useState<{
    livraisonId: number
    message: string
  } | null>(null)
  const [confirmation, setConfirmation] = useState<string | null>(null)
  const [maPosition, setMaPosition] = useState<Coordonnees | null>(null)
  const [localisationEnCours, setLocalisationEnCours] = useState(false)
  const [localisationErreur, setLocalisationErreur] = useState<string | null>(
    null,
  )

  const [rechercheAdresse, setRechercheAdresse] = useState('')
  const [adresseRecherchee, setAdresseRecherchee] = useState<GeocodeResult | null>(null)
  const [geocodeEnCours, setGeocodeEnCours] = useState(false)
  const [geocodeErreur, setGeocodeErreur] = useState<string | null>(null)
  const [depotRouteId, setDepotRouteId] = useState<number | null>(null)
  const [itineraireCalcule, setItineraireCalcule] = useState<RouteResult | null>(null)
  const [itineraireEnCours, setItineraireEnCours] = useState(false)
  const [itineraireErreur, setItineraireErreur] = useState<string | null>(null)

  const depotsLivraisons = useMemo(() => {
    const connus = new Map<
      number,
      {
        id: number
        nom: string
        adresse: string | null
        latitude: number
        longitude: number
      }
    >()
    for (const livraison of [
      ...(disponibles.data ?? []),
      ...(tournee.data ?? []),
    ]) {
      if (
        livraison.point_depot_id &&
        livraison.point_depot &&
        livraison.depot_latitude !== null &&
        livraison.depot_longitude !== null
      ) {
        connus.set(livraison.point_depot_id, {
          id: livraison.point_depot_id,
          nom: livraison.point_depot,
          adresse: livraison.depot_adresse,
          latitude: livraison.depot_latitude,
          longitude: livraison.depot_longitude,
        })
      }
    }
    return Array.from(connus.values())
  }, [disponibles.data, tournee.data])

  // Liste complète des dépôts ; à défaut, ceux des livraisons déjà chargées.
  const pointsDepot = listeDepots.data ?? depotsLivraisons
  const depotRoute =
    pointsDepot.find((point) => point.id === depotRouteId) ??
    (maPosition ? depotLePlusProche(maPosition, pointsDepot) : null) ??
    depotParDefaut(pointsDepot)

  const depots = useMemo(
    () => pointsDepot.map(({ id, nom }) => ({ id, nom })),
    [pointsDepot],
  )

  const reperesCarte = useMemo<MapMarker[]>(() => {
    // Seuls les dépôts utiles sont affichés, pour garder un zoom lisible.
    const affiches =
      depotRoute && !depotsLivraisons.some((point) => point.id === depotRoute.id)
        ? [...depotsLivraisons, depotRoute]
        : depotsLivraisons
    const reperes: MapMarker[] = affiches.map((point) => ({
      id: `depot-${point.id}`,
      position: { lat: point.latitude, lng: point.longitude },
      title: point.adresse ? `${point.nom} — ${point.adresse}` : point.nom,
      couleur: '#145c45',
    }))
    if (maPosition) {
      reperes.push({
        id: 'ma-position',
        position: { lat: maPosition.latitude, lng: maPosition.longitude },
        title: 'Ma position',
        couleur: '#2563eb',
      })
    } else if (adresseRecherchee) {
      reperes.push({
        id: 'adresse-recherchee',
        position: { lat: adresseRecherchee.lat, lng: adresseRecherchee.lon },
        title: adresseRecherchee.display_name,
        couleur: '#f59e0b',
      })
    }
    return reperes
  }, [depotsLivraisons, depotRoute, maPosition, adresseRecherchee])

  const { reload: reloadObjectifs } = objectifs
  const { reload: reloadTournee } = tournee
  const { reload: reloadDisponibles } = disponibles
  const { reload: reloadTerminees } = terminees
  const { reload: reloadVentes } = ventes

  const recharger = useCallback(() => {
    void reloadObjectifs()
    void reloadTournee()
    void reloadDisponibles()
    void reloadTerminees()
    void reloadVentes()
  }, [
    reloadObjectifs,
    reloadTournee,
    reloadDisponibles,
    reloadTerminees,
    reloadVentes,
  ])

  async function prendre(livraison: Livraison): Promise<void> {
    setActionEnCours(livraison.id)
    setActionErreur(null)
    setConfirmation(null)
    try {
      await agentApiRoutes.prendre(livraison.id)
      recharger()
    } catch (erreur) {
      setActionErreur({
        livraisonId: livraison.id,
        message: getErrorMessage(erreur, 'Prise en charge impossible.'),
      })
    } finally {
      setActionEnCours(null)
    }
  }

  async function livrer(livraison: Livraison): Promise<void> {
    setActionEnCours(livraison.id)
    setActionErreur(null)
    setConfirmation(null)
    try {
      const coordonnees = await lirePosition()
      await agentApiRoutes.livrer(
        livraison.id,
        coordonnees.latitude,
        coordonnees.longitude,
      )
      setConfirmation(`Livraison #${livraison.id} terminée : le client a été livré.`)
      recharger()
    } catch (erreur) {
      setActionErreur({
        livraisonId: livraison.id,
        message: `Livraison non terminée. ${getErrorMessage(erreur, 'Réessayez.')}`,
      })
    } finally {
      setActionEnCours(null)
    }
  }

  async function meLocaliser(): Promise<void> {
    setLocalisationEnCours(true)
    setLocalisationErreur(null)
    try {
      setMaPosition(await lirePosition())
    } catch (erreur) {
      setLocalisationErreur(getErrorMessage(erreur, 'Localisation impossible.'))
    } finally {
      setLocalisationEnCours(false)
    }
  }

  async function rechercherAdresse(): Promise<void> {
    const q = rechercheAdresse.trim()
    if (!q) {
      setGeocodeErreur("Saisissez une adresse à rechercher.")
      return
    }
    setGeocodeEnCours(true)
    setGeocodeErreur(null)
    setAdresseRecherchee(null)
    setItineraireCalcule(null)
    try {
      const resultat = await agentApiRoutes.geocode(q)
      setAdresseRecherchee(resultat)
    } catch (erreur) {
      setGeocodeErreur(getErrorMessage(erreur, 'Géocodage impossible.'))
    } finally {
      setGeocodeEnCours(false)
    }
  }

  async function calculerItineraire(): Promise<void> {
    if (!depotRoute) {
      setItineraireErreur('Aucun dépôt sélectionné pour le calcul.')
      return
    }
    const origine = maPosition
      ? { lat: maPosition.latitude, lon: maPosition.longitude }
      : adresseRecherchee
        ? { lat: adresseRecherchee.lat, lon: adresseRecherchee.lon }
        : null
    if (!origine) {
      setItineraireErreur("Localisez-vous ou recherchez une adresse d'abord.")
      return
    }
    setItineraireEnCours(true)
    setItineraireErreur(null)
    setItineraireCalcule(null)
    try {
      const resultat = await agentApiRoutes.route({
        origin: origine,
        destination: { lat: depotRoute.latitude, lon: depotRoute.longitude },
      })
      setItineraireCalcule(resultat)
    } catch (erreur) {
      setItineraireErreur(getErrorMessage(erreur, "Calcul d'itinéraire impossible."))
    } finally {
      setItineraireEnCours(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-slate-900 text-white">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Triad
            </p>
            <h1 className="truncate text-base font-semibold">
              {ROLE_LABEL.agent}
            </h1>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="shrink-0 rounded-lg border border-white/30 px-3 py-1.5 text-xs font-medium transition hover:bg-white/10"
          >
            Déconnexion
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-4 px-4 py-5">
        <section className={CARD}>
          <h2 className="text-lg font-semibold text-slate-900">Mon profil</h2>
          {profil.error && !profil.data ? (
            <div className="mt-3">
              <RetryError
                message={profil.error}
                onRetry={() => {
                  void profil.reload()
                }}
              />
            </div>
          ) : profil.data ? (
            <dl className="mt-3 space-y-1 text-sm text-slate-600">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Nom</dt>
                <dd className="text-right font-medium">{profil.data.nom}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Téléphone</dt>
                <dd className="font-medium">{profil.data.telephone}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Double authentification</dt>
                <dd className="font-medium">
                  {profil.data.deux_fa_actif ? 'Activée' : 'Désactivée'}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-xs text-slate-400">Chargement du profil…</p>
          )}
        </section>

        <AgentObjectifsCard
          objectifs={objectifs.data}
          loading={objectifs.loading}
          error={objectifs.error}
          onRetry={() => {
            void objectifs.reload()
          }}
        />

        <section className={CARD}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Carte des dépôts
            </h2>
            <button
              type="button"
              onClick={() => {
                void meLocaliser()
              }}
              disabled={localisationEnCours}
              className="rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-100 disabled:opacity-50"
            >
              {localisationEnCours ? 'Localisation…' : 'Me localiser'}
            </button>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Repères verts : dépôts de vos livraisons et dépôt choisi. Repère bleu : votre
            position. Chaque livraison propose un lien d’itinéraire.
          </p>
          {localisationErreur ? (
            <div className="mt-3">
              <FormAlert variant="error">{localisationErreur}</FormAlert>
            </div>
          ) : null}

          <div className="mt-3 space-y-2">
            <label className="block text-xs text-slate-500">
              Rechercher une adresse
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={rechercheAdresse}
                  onChange={(event) => setRechercheAdresse(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      void rechercherAdresse()
                    }
                  }}
                  placeholder="Ex. Abidjan, Cocody"
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-800 outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    void rechercherAdresse()
                  }}
                  disabled={geocodeEnCours}
                  className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  {geocodeEnCours ? '...' : 'Rechercher'}
                </button>
              </div>
            </label>
            {geocodeErreur ? <FormAlert variant="error">{geocodeErreur}</FormAlert> : null}
            {adresseRecherchee ? (
              <p className="text-[11px] text-slate-500">
                Adresse trouvée : {adresseRecherchee.display_name}
              </p>
            ) : null}

            {pointsDepot.length > 0 ? (
              <label className="block text-xs text-slate-500">
                Dépôt destination (itinéraire)
                <select
                  value={depotRoute?.id ?? ''}
                  onChange={(event) => {
                    setDepotRouteId(Number(event.target.value))
                    setItineraireCalcule(null)
                    setItineraireErreur(null)
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-800 outline-none"
                >
                  {pointsDepot.map((point) => (
                    <option key={point.id} value={point.id}>
                      {point.nom}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <button
              type="button"
              onClick={() => {
                void calculerItineraire()
              }}
              disabled={itineraireEnCours || (!maPosition && !adresseRecherchee) || pointsDepot.length === 0}
              className="w-full rounded-xl border border-blue-200 bg-blue-50 py-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
            >
              {itineraireEnCours ? 'Calcul…' : "Calculer l'itinéraire"}
            </button>
            {itineraireErreur ? <FormAlert variant="error">{itineraireErreur}</FormAlert> : null}
            {itineraireCalcule ? (
              <p className="rounded-xl bg-blue-50 p-3 text-xs text-blue-700">
                Itinéraire calculé : {(itineraireCalcule.distance / 1000).toFixed(2)} km ·{' '}
                {Math.round(itineraireCalcule.duration / 60)} min.
              </p>
            ) : null}
          </div>

          {pointsDepot.length === 0 && !maPosition && !adresseRecherchee ? (
            <p className="mt-3 rounded-xl bg-slate-100 p-3 text-xs text-slate-500">
              Aucun dépôt géolocalisé pour l’instant. Prenez une livraison ou
              utilisez « Me localiser ».
            </p>
          ) : (
            <OsmMap
              markers={reperesCarte}
              center={
                maPosition
                  ? { lat: maPosition.latitude, lng: maPosition.longitude }
                  : undefined
              }
              zoom={14}
              heightClassName="h-48"
              routeGeometry={itineraireCalcule?.geometry ?? null}
              fallback={
                <div className="flex h-32 flex-col items-center justify-center rounded-xl border border-emerald-100 bg-gradient-to-br from-brand-50 to-emerald-100 text-center text-xs text-brand-700">
                  <span aria-hidden="true" className="text-2xl">
                    ⚑
                  </span>
                  <span className="mt-1">
                    {pointsDepot.length} dépôt(s)
                    {maPosition ? ' · position connue' : ''}
                  </span>
                </div>
              }
            />
          )}
        </section>

        <section className={CARD}>
          <h2 className="text-sm font-semibold text-slate-900">
            Livraisons disponibles
          </h2>
          {disponibles.error && !disponibles.data ? (
            <div className="mt-3">
              <RetryError
                message={disponibles.error}
                onRetry={() => {
                  void disponibles.reload()
                }}
              />
            </div>
          ) : !disponibles.data ? (
            <p className="mt-3 text-xs text-slate-400">Chargement…</p>
          ) : disponibles.data.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              Aucune livraison disponible pour le moment.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {disponibles.data.map((livraison) => (
                <LivraisonCard
                  key={livraison.id}
                  livraison={livraison}
                  positionAgent={maPosition}
                  actionLabel="Prendre en charge"
                  busy={actionEnCours === livraison.id}
                  erreur={
                    actionErreur?.livraisonId === livraison.id
                      ? actionErreur.message
                      : null
                  }
                  onAction={(selection) => {
                    void prendre(selection)
                  }}
                />
              ))}
            </div>
          )}
        </section>

        <section className={CARD}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Ma tournée du jour
            </h2>
            <button
              type="button"
              onClick={() => {
                void tournee.reload()
              }}
              className="text-[11px] font-semibold text-brand-600 underline"
            >
              Actualiser
            </button>
          </div>
          {confirmation ? (
            <div className="mt-3">
              <FormAlert variant="success">{confirmation}</FormAlert>
            </div>
          ) : null}
          {tournee.error && !tournee.data ? (
            <div className="mt-3">
              <RetryError
                message={tournee.error}
                onRetry={() => {
                  void tournee.reload()
                }}
              />
            </div>
          ) : !tournee.data ? (
            <p className="mt-3 text-xs text-slate-400">Chargement…</p>
          ) : tournee.data.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              Aucune livraison en cours aujourd’hui.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {tournee.data.map((livraison) => (
                <LivraisonCard
                  key={livraison.id}
                  livraison={livraison}
                  positionAgent={maPosition}
                  actionLabel="Terminer avec GPS"
                  variant="outline"
                  busy={actionEnCours === livraison.id}
                  erreur={
                    actionErreur?.livraisonId === livraison.id
                      ? actionErreur.message
                      : null
                  }
                  onAction={(selection) => {
                    void livrer(selection)
                  }}
                />
              ))}
            </div>
          )}
        </section>

        <section className={CARD}>
          <h2 className="text-sm font-semibold text-slate-900">
            Livraisons terminées
          </h2>
          {terminees.error && !terminees.data ? (
            <div className="mt-3">
              <RetryError
                message={terminees.error}
                onRetry={() => {
                  void terminees.reload()
                }}
              />
            </div>
          ) : !terminees.data ? (
            <p className="mt-3 text-xs text-slate-400">Chargement…</p>
          ) : terminees.data.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              Aucune livraison terminée.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {terminees.data.map((livraison) => (
                <li
                  key={livraison.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-700">
                      #{livraison.id} · {livraison.client_telephone}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Commande du {formatDateTime(livraison.date_heure)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      Livrée
                    </span>
                    <p className="mt-1 font-semibold">
                      {formatFcfa(livraison.montant_percu)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {produits.error && !produits.data ? (
          <RetryError
            message={produits.error}
            onRetry={() => {
              void produits.reload()
            }}
          />
        ) : (
          <VenteForm
            produits={produits.data ?? []}
            depots={depots}
            onSaved={recharger}
          />
        )}

        <section className={CARD}>
          <h2 className="text-sm font-semibold text-slate-900">Mes ventes</h2>
          {ventes.error && !ventes.data ? (
            <div className="mt-3">
              <RetryError
                message={ventes.error}
                onRetry={() => {
                  void ventes.reload()
                }}
              />
            </div>
          ) : !ventes.data ? (
            <p className="mt-3 text-xs text-slate-400">Chargement…</p>
          ) : ventes.data.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              Aucune vente enregistrée.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {ventes.data.map((vente) => (
                <li
                  key={vente.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-700">
                      #{vente.id} · {vente.client_telephone}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatDateTime(vente.date_heure)} ·{' '}
                      {vente.point_depot ?? 'Dépôt non précisé'}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold">
                    {formatFcfa(vente.montant_percu)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}

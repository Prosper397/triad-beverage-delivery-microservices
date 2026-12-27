import { useMemo, useState } from 'react'

import { clientApiRoutes, type CommandeCreee, type GeocodeResult, type RouteResult } from '../api/client'
import { getErrorMessage } from '../api/errors'
import { ROLE_LABEL } from '../auth/roles'
import { useAuth } from '../auth/useAuth'
import { FormAlert } from '../components/FormAlert'
import { OsmMap, type MapMarker } from '../components/maps/OsmMap'
import { RetryError } from '../components/RetryError'
import { useApiResource } from '../hooks/useApiResource'
import { lirePosition } from '../utils/geolocation'
import {
  lienCarteOsm,
  lienItineraire,
  lienVisite360,
} from '../utils/openStreetMap'
import { visuelProduit } from '../utils/produitImage'
import {
  formatDateTime,
  formatFcfa,
  SALE_STATUS_CLASSES,
  SALE_STATUS_LABELS,
} from '../utils/format'

interface PositionVerifiee {
  depotId: number
  latitude: number
  longitude: number
  distanceKm: number
  distanceMaxKm: number
  autorise: boolean
}

const CARD = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm'

export function ClientHomePage() {
  const { signOut } = useAuth()

  const profil = useApiResource(clientApiRoutes.me)
  const produits = useApiResource(clientApiRoutes.produits)
  const depots = useApiResource(clientApiRoutes.pointsDepot)
  const commandes = useApiResource(clientApiRoutes.mesCommandes)
  const visite = useApiResource(clientApiRoutes.statutVisite3d)

  const [recherche, setRecherche] = useState('')
  const [quantites, setQuantites] = useState<Record<number, number>>({})
  const [depotChoisi, setDepotChoisi] = useState<number | null>(null)
  const [position, setPosition] = useState<PositionVerifiee | null>(null)
  const [localisationEnCours, setLocalisationEnCours] = useState(false)
  const [positionErreur, setPositionErreur] = useState<string | null>(null)
  const [commandeEnCours, setCommandeEnCours] = useState(false)
  const [commandeErreur, setCommandeErreur] = useState<string | null>(null)
  const [derniereCommande, setDerniereCommande] = useState<CommandeCreee | null>(
    null,
  )
  const [debloquetEnCours, setDebloquetEnCours] = useState(false)
  const [visiteErreur, setVisiteErreur] = useState<string | null>(null)
  const [visiteMessage, setVisiteMessage] = useState<string | null>(null)

  const [rechercheAdresse, setRechercheAdresse] = useState('')
  const [adresseRecherchee, setAdresseRecherchee] = useState<GeocodeResult | null>(null)
  const [geocodeEnCours, setGeocodeEnCours] = useState(false)
  const [geocodeErreur, setGeocodeErreur] = useState<string | null>(null)
  const [itineraireCalcule, setItineraireCalcule] = useState<RouteResult | null>(null)
  const [itineraireEnCours, setItineraireEnCours] = useState(false)
  const [itineraireErreur, setItineraireErreur] = useState<string | null>(null)

  const listeDepots = depots.data ?? []
  const depot =
    listeDepots.find((point) => point.id === depotChoisi) ?? listeDepots[0] ?? null

  const produitsFiltres = useMemo(() => {
    const terme = recherche.trim().toLowerCase()
    return (produits.data ?? []).filter((produit) =>
      produit.nom.toLowerCase().includes(terme),
    )
  }, [produits.data, recherche])

  const panier = useMemo(
    () =>
      Object.entries(quantites).flatMap(([id, quantite]) => {
        const produit = (produits.data ?? []).find((p) => p.id === Number(id))
        return produit
          ? [{ produit, quantite, sousTotal: produit.prix * quantite }]
          : []
      }),
    [quantites, produits.data],
  )
  const total = panier.reduce((somme, ligne) => somme + ligne.sousTotal, 0)
  const nombreArticles = panier.reduce((somme, ligne) => somme + ligne.quantite, 0)

  const positionValide = Boolean(
    depot && position && position.depotId === depot.id && position.autorise,
  )

  const positionCourante =
    depot && position && position.depotId === depot.id ? position : null

  const reperesCarte = useMemo<MapMarker[]>(() => {
    if (!depot) return []
    const reperes: MapMarker[] = [
      {
        id: `depot-${depot.id}`,
        position: { lat: depot.latitude, lng: depot.longitude },
        title: depot.adresse ? `${depot.nom} — ${depot.adresse}` : depot.nom,
        couleur: '#145c45',
      },
    ]
    if (positionCourante) {
      reperes.push({
        id: 'ma-position',
        position: {
          lat: positionCourante.latitude,
          lng: positionCourante.longitude,
        },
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
  }, [depot, positionCourante, adresseRecherchee])

  const itineraire = depot
    ? lienItineraire(
        { latitude: depot.latitude, longitude: depot.longitude },
        positionCourante,
      )
    : undefined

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
      const resultat = await clientApiRoutes.geocode(q)
      setAdresseRecherchee(resultat)
    } catch (erreur) {
      setGeocodeErreur(getErrorMessage(erreur, 'Géocodage impossible.'))
    } finally {
      setGeocodeEnCours(false)
    }
  }

  async function calculerItineraire(): Promise<void> {
    if (!depot) return
    const origine = positionCourante
      ? { lat: positionCourante.latitude, lon: positionCourante.longitude }
      : adresseRecherchee
        ? { lat: adresseRecherchee.lat, lon: adresseRecherchee.lon }
        : null
    if (!origine) {
      setItineraireErreur("Vérifiez votre position ou recherchez une adresse d'abord.")
      return
    }
    setItineraireEnCours(true)
    setItineraireErreur(null)
    setItineraireCalcule(null)
    try {
      const resultat = await clientApiRoutes.route({
        origin: origine,
        destination: { lat: depot.latitude, lon: depot.longitude },
      })
      setItineraireCalcule(resultat)
    } catch (erreur) {
      setItineraireErreur(getErrorMessage(erreur, "Calcul d'itinéraire impossible."))
    } finally {
      setItineraireEnCours(false)
    }
  }

  function ajusterQuantite(produitId: number, delta: number): void {
    setQuantites((courantes) => {
      const suivante = Math.max(0, (courantes[produitId] ?? 0) + delta)
      const copie = { ...courantes }
      if (suivante === 0) delete copie[produitId]
      else copie[produitId] = suivante
      return copie
    })
  }

  async function verifierPosition(): Promise<void> {
    if (!depot) return
    setLocalisationEnCours(true)
    setPositionErreur(null)
    try {
      const coordonnees = await lirePosition()
      const resultat = await clientApiRoutes.distanceCheck({
        point_depot_id: depot.id,
        ...coordonnees,
      })
      setPosition({
        depotId: depot.id,
        ...coordonnees,
        distanceKm: resultat.distance_km,
        distanceMaxKm: resultat.distance_max_km,
        autorise: resultat.autorise,
      })
      if (!resultat.autorise) {
        setPositionErreur(
          `Vous êtes à ${resultat.distance_km} km du dépôt : rapprochez-vous à moins de ${resultat.distance_max_km} km.`,
        )
      }
    } catch (erreur) {
      setPosition(null)
      setPositionErreur(getErrorMessage(erreur, 'Vérification de position impossible.'))
    } finally {
      setLocalisationEnCours(false)
    }
  }

  async function passerCommande(): Promise<void> {
    if (!depot || !position || !positionValide || panier.length === 0) return
    setCommandeEnCours(true)
    setCommandeErreur(null)
    setDerniereCommande(null)
    try {
      const resultat = await clientApiRoutes.creerCommande({
        point_depot_id: depot.id,
        latitude: position.latitude,
        longitude: position.longitude,
        lignes: panier.map(({ produit, quantite }) => ({
          produit_id: produit.id,
          quantite,
        })),
      })
      setDerniereCommande(resultat)
      setQuantites({})
      await commandes.reload()
    } catch (erreur) {
      setCommandeErreur(getErrorMessage(erreur, 'Commande impossible.'))
    } finally {
      setCommandeEnCours(false)
    }
  }

  async function debloquerVisite(): Promise<void> {
    setDebloquetEnCours(true)
    setVisiteErreur(null)
    setVisiteMessage(null)
    try {
      const resultat = await clientApiRoutes.debloquerVisite3d()
      setVisiteMessage(resultat.message)
      await visite.reload()
    } catch (erreur) {
      setVisiteErreur(getErrorMessage(erreur, 'Déblocage impossible.'))
    } finally {
      setDebloquetEnCours(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-brand-600 text-white">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-100">
              Triad
            </p>
            <h1 className="truncate text-base font-semibold">
              {ROLE_LABEL.client}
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
          <h2 className="text-lg font-semibold text-slate-900">Mon espace</h2>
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

        <section className={CARD}>
          <h2 className="text-sm font-semibold text-slate-900">Catalogue</h2>
          <label className="mt-3 flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3">
            <span aria-hidden="true" className="text-slate-400">
              ⌕
            </span>
            <input
              type="search"
              value={recherche}
              onChange={(event) => setRecherche(event.target.value)}
              placeholder="Rechercher une boisson"
              aria-label="Rechercher une boisson"
              className="w-full bg-transparent p-3 text-sm outline-none placeholder:text-slate-400"
            />
          </label>

          {produits.error && !produits.data ? (
            <div className="mt-3">
              <RetryError
                message={produits.error}
                onRetry={() => {
                  void produits.reload()
                }}
              />
            </div>
          ) : !produits.data ? (
            <p className="mt-3 text-xs text-slate-400">Chargement du catalogue…</p>
          ) : produitsFiltres.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">Aucune boisson trouvée.</p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3">
              {produitsFiltres.map((produit) => {
                const quantite = quantites[produit.id] ?? 0
                const visuel = visuelProduit(produit.nom, produit.image_url)
                return (
                  <article
                    key={produit.id}
                    className="flex flex-col rounded-xl border border-slate-200 p-3"
                  >
                    <img
                      src={visuel.src}
                      alt={visuel.alt}
                      width={800}
                      height={600}
                      loading="lazy"
                      decoding="async"
                      className="mb-2 aspect-[4/3] w-full rounded-lg bg-slate-100 object-cover"
                    />
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-brand-600">
                      {produit.type}
                    </p>
                    <h3 className="mt-1 min-h-10 text-sm font-semibold text-slate-800">
                      {produit.nom}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-accent-600">
                      {formatFcfa(produit.prix)}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        aria-label={`Retirer ${produit.nom}`}
                        onClick={() => ajusterQuantite(produit.id, -1)}
                        disabled={quantite === 0}
                        className="h-7 w-7 rounded-lg border border-slate-300 text-slate-600 disabled:opacity-40"
                      >
                        −
                      </button>
                      <span className="min-w-6 text-center text-sm font-semibold">
                        {quantite}
                      </span>
                      <button
                        type="button"
                        aria-label={`Ajouter ${produit.nom}`}
                        onClick={() => ajusterQuantite(produit.id, 1)}
                        className="h-7 w-7 rounded-lg bg-brand-600 text-white"
                      >
                        +
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <section className={CARD}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Mon panier</h2>
            <span className="text-xs text-slate-400">
              {nombreArticles === 0 ? 'vide' : `${nombreArticles} article(s)`}
            </span>
          </div>
          {panier.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400">
              Ajoutez des boissons depuis le catalogue.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {panier.map(({ produit, quantite, sousTotal }) => (
                <li
                  key={produit.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate text-slate-600">
                    {quantite} × {produit.nom}
                  </span>
                  <span className="shrink-0 font-medium">
                    {formatFcfa(sousTotal)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
            <span className="text-slate-500">Total</span>
            <strong>{formatFcfa(total)}</strong>
          </div>
          {panier.length > 0 ? (
            <button
              type="button"
              onClick={() => setQuantites({})}
              className="mt-2 text-[11px] text-slate-400 underline"
            >
              Vider le panier
            </button>
          ) : null}
        </section>

        <section className={CARD}>
          <h2 className="text-sm font-semibold text-slate-900">Point de livraison</h2>
          {depots.error && !depots.data ? (
            <div className="mt-3">
              <RetryError
                message={depots.error}
                onRetry={() => {
                  void depots.reload()
                }}
              />
            </div>
          ) : depot ? (
            <>
              <label className="mt-3 block text-xs text-slate-500">
                Dépôt sélectionné
                <select
                  value={depot.id}
                  onChange={(event) => {
                    setDepotChoisi(Number(event.target.value))
                    setPositionErreur(null)
                    setItineraireCalcule(null)
                    setItineraireErreur(null)
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-800 outline-none"
                >
                  {listeDepots.map((point) => (
                    <option key={point.id} value={point.id}>
                      {point.nom}
                      {point.adresse ? ` — ${point.adresse}` : ''}
                    </option>
                  ))}
                </select>
              </label>

              <div className="mt-3">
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
                {geocodeErreur ? (
                  <div className="mt-2">
                    <FormAlert variant="error">{geocodeErreur}</FormAlert>
                  </div>
                ) : null}
                {adresseRecherchee ? (
                  <p className="mt-2 text-[11px] text-slate-500">
                    Adresse trouvée : {adresseRecherchee.display_name}
                  </p>
                ) : null}
              </div>

              <OsmMap
                markers={reperesCarte}
                center={{ lat: depot.latitude, lng: depot.longitude }}
                zoom={15}
                heightClassName="h-44"
                directionsUrl={itineraire}
                directionsLabel="Itinéraire vers le dépôt"
                routeGeometry={itineraireCalcule?.geometry ?? null}
                fallback={
                  <div className="relative flex h-28 items-center justify-center overflow-hidden rounded-xl border border-emerald-100 bg-gradient-to-br from-brand-50 to-emerald-100">
                    <span className="absolute left-3 top-3 rounded bg-white/90 px-2 py-1 text-[11px] text-brand-700">
                      {depot.nom}
                    </span>
                    <span aria-hidden="true" className="text-3xl text-brand-600">
                      ⚑
                    </span>
                  </div>
                }
              />

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void verifierPosition()
                  }}
                  disabled={localisationEnCours}
                  className="rounded-xl border border-brand-200 bg-brand-50 py-2.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 disabled:opacity-50"
                >
                  {localisationEnCours ? 'Vérification…' : 'Vérifier ma position'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void calculerItineraire()
                  }}
                  disabled={itineraireEnCours || (!positionCourante && !adresseRecherchee)}
                  className="rounded-xl border border-blue-200 bg-blue-50 py-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
                >
                  {itineraireEnCours ? 'Calcul…' : "Calculer l'itinéraire"}
                </button>
              </div>

              {itineraireErreur ? (
                <div className="mt-2">
                  <FormAlert variant="error">{itineraireErreur}</FormAlert>
                </div>
              ) : null}
              {itineraireCalcule ? (
                <p className="mt-2 rounded-xl bg-blue-50 p-3 text-xs text-blue-700">
                  Itinéraire calculé : {(itineraireCalcule.distance / 1000).toFixed(2)} km ·{' '}
                  {Math.round(itineraireCalcule.duration / 60)} min.
                </p>
              ) : null}

              {positionErreur ? (
                <div className="mt-3">
                  <FormAlert variant="error">{positionErreur}</FormAlert>
                </div>
              ) : null}

              <p
                className={`mt-3 rounded-xl p-3 text-xs leading-relaxed ${
                  positionValide
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {positionValide && position
                  ? `Position vérifiée : ${position.distanceKm} km du dépôt (maximum ${position.distanceMaxKm} km).`
                  : 'Position non vérifiée : il faut être à moins de 1 km du dépôt pour valider.'}
              </p>

              {commandeErreur ? (
                <div className="mt-3">
                  <FormAlert variant="error">{commandeErreur}</FormAlert>
                </div>
              ) : null}
              {derniereCommande ? (
                <div className="mt-3">
                  <FormAlert variant="info">
                    Commande #{derniereCommande.id} enregistrée —{' '}
                    {formatFcfa(derniereCommande.montant_total)}.
                  </FormAlert>
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  void passerCommande()
                }}
                disabled={!positionValide || panier.length === 0 || commandeEnCours}
                className="mt-3 w-full rounded-xl bg-accent-500 py-3 text-sm font-bold text-white transition hover:bg-accent-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                {commandeEnCours
                  ? 'Envoi en cours…'
                  : 'Valider la commande'}
              </button>
            </>
          ) : (
            <p className="mt-3 text-xs text-slate-400">
              Chargement des points de dépôt…
            </p>
          )}
        </section>

        <section className="rounded-2xl bg-slate-900 p-4 text-white shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Visite guidée 360°</h2>
              <p className="mt-1 text-[11px] text-slate-300">
                Découvrez le dépôt en 3D
              </p>
            </div>
            <span className="rounded-lg bg-accent-500 px-3 py-2 text-center text-[11px] font-bold">
              {visite.data?.visite_3d_debloquee ? 'Débloquée' : '200 FCFA'}
            </span>
          </div>

          {visite.error && !visite.data ? (
            <div className="mt-3">
              <RetryError
                message={visite.error}
                onRetry={() => {
                  void visite.reload()
                }}
              />
            </div>
          ) : (
            <>
              {visite.data?.visite_3d_debloquee ? (
                <div className="mt-3 space-y-2">
                  <p className="text-[11px] text-slate-300">
                    Accès débloqué. Explorez le dépôt et ses environs à 360°
                    grâce à l’imagerie de rue libre Mapillary.
                  </p>
                  {depot ? (
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={lienVisite360({
                          latitude: depot.latitude,
                          longitude: depot.longitude,
                        })}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex rounded-lg bg-white px-3 py-2 text-[11px] font-semibold text-slate-900 transition hover:bg-slate-100"
                      >
                        Ouvrir la visite 360° ↗
                      </a>
                      <a
                        href={lienCarteOsm(
                          {
                            latitude: depot.latitude,
                            longitude: depot.longitude,
                          },
                          18,
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex rounded-lg border border-white/30 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-white/10"
                      >
                        Voir sur OpenStreetMap ↗
                      </a>
                    </div>
                  ) : null}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    void debloquerVisite()
                  }}
                  disabled={debloquetEnCours}
                  className="mt-3 w-full rounded-lg bg-white py-2.5 text-xs font-semibold text-slate-900 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  {debloquetEnCours
                    ? 'Déblocage en cours…'
                    : 'Débloquer pour 200 FCFA (paiement simulé)'}
                </button>
              )}
              {visiteErreur ? (
                <div className="mt-3">
                  <FormAlert variant="error">{visiteErreur}</FormAlert>
                </div>
              ) : null}
              {visiteMessage ? (
                <p className="mt-3 text-[11px] text-emerald-300">{visiteMessage}</p>
              ) : null}
            </>
          )}
        </section>

        <section className={CARD}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Mes commandes</h2>
            <button
              type="button"
              onClick={() => {
                void commandes.reload()
              }}
              className="text-[11px] font-semibold text-brand-600 underline"
            >
              Actualiser
            </button>
          </div>
          {commandes.error && !commandes.data ? (
            <div className="mt-3">
              <RetryError
                message={commandes.error}
                onRetry={() => {
                  void commandes.reload()
                }}
              />
            </div>
          ) : !commandes.data ? (
            <p className="mt-3 text-xs text-slate-400">
              Chargement de l’historique…
            </p>
          ) : commandes.data.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              Aucune commande pour le moment.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {commandes.data.map((commande) => (
                <li
                  key={commande.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-700">
                      #{commande.id} · {commande.point_depot ?? 'Dépôt inconnu'}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatDateTime(commande.date_heure)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        SALE_STATUS_CLASSES[commande.statut] ??
                        'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {SALE_STATUS_LABELS[commande.statut] ?? commande.statut}
                    </span>
                    <p className="mt-1 font-semibold">
                      {formatFcfa(commande.montant_percu)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}

import { useState, type FormEvent } from 'react'

import { getErrorMessage } from '../api/errors'
import { managerApiRoutes, type DepotGestion } from '../api/manager'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import {
  EmptyHint,
  SectionError,
  Skeleton,
} from '../components/dashboard/DashboardStates'
import { FormAlert } from '../components/FormAlert'
import { useManagerResource } from '../hooks/useManagerResource'

const CARD = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm'
const INPUT =
  'w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100'

const DEFAULTS = { distance: '1', objectif: '12' }

export function ParametresPage() {
  const profil = useManagerResource(managerApiRoutes.me)
  const parametres = useManagerResource(managerApiRoutes.parametres)
  const depots = useManagerResource(managerApiRoutes.depots)

  const [distance, setDistance] = useState(DEFAULTS.distance)
  const [objectif, setObjectif] = useState(DEFAULTS.objectif)
  const [settingsBusy, setSettingsBusy] = useState(false)
  const [settingsError, setSettingsError] = useState<string | null>(null)
  const [settingsMessage, setSettingsMessage] = useState<string | null>(null)

  const [editingDepot, setEditingDepot] = useState<DepotGestion | null>(null)
  const [depotNom, setDepotNom] = useState('')
  const [depotAdresse, setDepotAdresse] = useState('')
  const [depotLatitude, setDepotLatitude] = useState('6.1319')
  const [depotLongitude, setDepotLongitude] = useState('1.2228')
  const [depotBusy, setDepotBusy] = useState(false)
  const [depotError, setDepotError] = useState<string | null>(null)
  const [depotMessage, setDepotMessage] = useState<string | null>(null)

  const [syncedParametres, setSyncedParametres] = useState(parametres.data)
  if (parametres.data !== syncedParametres) {
    setSyncedParametres(parametres.data)
    if (parametres.data) {
      setDistance(String(parametres.data.distance_max_km))
      setObjectif(String(parametres.data.objectif_livraisons_jour))
    }
  }

  async function enregistrerParametres(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSettingsError(null)
    setSettingsMessage(null)

    const distanceValue = Number(distance.replace(',', '.'))
    const objectifValue = Number(objectif.replace(',', '.'))
    if (!Number.isFinite(distanceValue) || distanceValue <= 0) {
      setSettingsError('La distance maximale doit être un nombre positif.')
      return
    }
    if (!Number.isInteger(objectifValue) || objectifValue <= 0) {
      setSettingsError("L'objectif doit être un nombre entier positif.")
      return
    }

    setSettingsBusy(true)
    try {
      const saved = await managerApiRoutes.enregistrerParametres({
        distance_max_km: distanceValue,
        objectif_livraisons_jour: objectifValue,
      })
      setDistance(String(saved.distance_max_km))
      setObjectif(String(saved.objectif_livraisons_jour))
      setSettingsMessage('Paramètres enregistrés et appliqués aux services.')
      await parametres.reload()
    } catch (caught) {
      setSettingsError(getErrorMessage(caught, 'Enregistrement impossible.'))
    } finally {
      setSettingsBusy(false)
    }
  }

  function reinitialiserDepot() {
    setEditingDepot(null)
    setDepotNom('')
    setDepotAdresse('')
    setDepotLatitude('6.1319')
    setDepotLongitude('1.2228')
  }

  function ouvrirEditionDepot(depot: DepotGestion) {
    setEditingDepot(depot)
    setDepotNom(depot.nom)
    setDepotAdresse(depot.adresse ?? '')
    setDepotLatitude(String(depot.latitude))
    setDepotLongitude(String(depot.longitude))
    setDepotError(null)
    setDepotMessage(null)
  }

  async function enregistrerDepot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setDepotError(null)
    setDepotMessage(null)

    const latitude = Number(depotLatitude.replace(',', '.'))
    const longitude = Number(depotLongitude.replace(',', '.'))
    if (!depotNom.trim()) {
      setDepotError('Le nom du dépôt est obligatoire.')
      return
    }
    if (
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      setDepotError('Coordonnées GPS invalides.')
      return
    }

    setDepotBusy(true)
    try {
      const payload = {
        nom: depotNom.trim(),
        adresse: depotAdresse.trim() || null,
        latitude,
        longitude,
      }
      if (editingDepot) {
        await managerApiRoutes.modifierDepot(editingDepot.id, payload)
        setDepotMessage('Point de dépôt mis à jour.')
      } else {
        await managerApiRoutes.creerDepot(payload)
        setDepotMessage('Point de dépôt ajouté.')
      }
      reinitialiserDepot()
      await depots.reload()
    } catch (caught) {
      setDepotError(getErrorMessage(caught, 'Enregistrement impossible.'))
    } finally {
      setDepotBusy(false)
    }
  }

  async function supprimerDepot(depot: DepotGestion) {
    if (!window.confirm(`Supprimer le dépôt « ${depot.nom} » ?`)) return
    setDepotBusy(true)
    setDepotError(null)
    setDepotMessage(null)
    try {
      await managerApiRoutes.supprimerDepot(depot.id)
      if (editingDepot?.id === depot.id) reinitialiserDepot()
      setDepotMessage('Point de dépôt supprimé.')
      await depots.reload()
    } catch (caught) {
      setDepotError(getErrorMessage(caught, 'Suppression impossible.'))
    } finally {
      setDepotBusy(false)
    }
  }

  return (
    <DashboardShell
      title="Paramètres"
      subtitle="Profil, règles métier et points de dépôt"
    >
      <div className="mx-auto max-w-6xl space-y-4">
        <section className={CARD}>
          <h2 className="text-sm font-semibold text-slate-900">Mon profil</h2>
          {profil.error && !profil.data ? (
            <div className="mt-3">
              <SectionError
                message={profil.error}
                onRetry={() => {
                  void profil.reload()
                }}
              />
            </div>
          ) : profil.data ? (
            <dl className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-3">
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-slate-400">
                  Nom
                </dt>
                <dd className="font-medium text-slate-800">{profil.data.nom}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-slate-400">
                  Téléphone
                </dt>
                <dd className="font-medium text-slate-800">
                  {profil.data.telephone}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-slate-400">
                  Double authentification
                </dt>
                <dd>
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      profil.data.deux_fa_actif
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {profil.data.deux_fa_actif ? 'Activée' : 'Désactivée'}
                  </span>
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-xs text-slate-400">Chargement du profil…</p>
          )}
        </section>

        <section className={CARD}>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Règles métier
            </h2>
            <p className="text-[11px] text-slate-400">
              Ces valeurs sont lues par les services client et agent à chaque
              requête.
            </p>
          </div>

          {parametres.error && !parametres.data ? (
            <div className="mt-3">
              <SectionError
                message={parametres.error}
                onRetry={() => {
                  void parametres.reload()
                }}
              />
            </div>
          ) : (
            <form
              onSubmit={enregistrerParametres}
              className="mt-3 grid gap-3 sm:grid-cols-3"
            >
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-600">
                  Distance max. de commande (km)
                </span>
                <input
                  type="number"
                  required
                  min={0.01}
                  max={1000}
                  step="0.01"
                  value={distance}
                  onChange={(event) => setDistance(event.target.value)}
                  className={INPUT}
                />
                <span className="mt-1 block text-[10px] text-slate-400">
                  Rayon autorisé autour du point de dépôt choisi.
                </span>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-600">
                  Objectif quotidien de l’agent
                </span>
                <input
                  type="number"
                  required
                  min={1}
                  max={1000}
                  step="1"
                  value={objectif}
                  onChange={(event) => setObjectif(event.target.value)}
                  className={INPUT}
                />
                <span className="mt-1 block text-[10px] text-slate-400">
                  Nombre de livraisons visé par jour et par agent.
                </span>
              </label>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={settingsBusy}
                  className="w-full rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {settingsBusy ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              </div>
            </form>
          )}

          {settingsMessage ? (
            <div className="mt-3">
              <FormAlert variant="info">{settingsMessage}</FormAlert>
            </div>
          ) : null}
          {settingsError ? (
            <div className="mt-3">
              <FormAlert variant="error">{settingsError}</FormAlert>
            </div>
          ) : null}
        </section>

        <section className={CARD}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {editingDepot
                  ? `Modifier « ${editingDepot.nom} »`
                  : 'Ajouter un point de dépôt'}
              </h2>
              <p className="text-[11px] text-slate-400">
                Les dépôts servent de référence pour la géolocalisation.
              </p>
            </div>
            {editingDepot ? (
              <button
                type="button"
                onClick={reinitialiserDepot}
                className="text-[11px] font-semibold text-brand-600 underline"
              >
                Annuler la modification
              </button>
            ) : null}
          </div>

          <form
            onSubmit={enregistrerDepot}
            className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
          >
            <label className="block lg:col-span-2">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Nom
              </span>
              <input
                type="text"
                required
                maxLength={120}
                value={depotNom}
                onChange={(event) => setDepotNom(event.target.value)}
                placeholder="Point de dépôt Lomé Centre"
                className={INPUT}
              />
            </label>
            <label className="block lg:col-span-3">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Adresse
              </span>
              <input
                type="text"
                maxLength={255}
                value={depotAdresse}
                onChange={(event) => setDepotAdresse(event.target.value)}
                placeholder="Boulevard du 13 Janvier, Lomé"
                className={INPUT}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Latitude
              </span>
              <input
                type="number"
                required
                min={-90}
                max={90}
                step="0.000001"
                value={depotLatitude}
                onChange={(event) => setDepotLatitude(event.target.value)}
                className={INPUT}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Longitude
              </span>
              <input
                type="number"
                required
                min={-180}
                max={180}
                step="0.000001"
                value={depotLongitude}
                onChange={(event) => setDepotLongitude(event.target.value)}
                className={INPUT}
              />
            </label>
            <div className="flex items-end lg:col-span-3">
              <button
                type="submit"
                disabled={depotBusy}
                className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {depotBusy
                  ? 'Enregistrement…'
                  : editingDepot
                    ? 'Enregistrer les modifications'
                    : 'Ajouter le dépôt'}
              </button>
            </div>
          </form>

          {depotMessage ? (
            <div className="mt-3">
              <FormAlert variant="info">{depotMessage}</FormAlert>
            </div>
          ) : null}
          {depotError ? (
            <div className="mt-3">
              <FormAlert variant="error">{depotError}</FormAlert>
            </div>
          ) : null}

          {depots.error && !depots.data ? (
            <div className="mt-4">
              <SectionError
                message={depots.error}
                onRetry={() => {
                  void depots.reload()
                }}
              />
            </div>
          ) : depots.loading && !depots.data ? (
            <div className="mt-4 space-y-2">
              {[0, 1].map((index) => (
                <Skeleton key={index} className="h-10 w-full" />
              ))}
            </div>
          ) : (depots.data ?? []).length === 0 ? (
            <EmptyHint>Aucun point de dépôt enregistré.</EmptyHint>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wide text-slate-400">
                    <th className="py-2 pr-3 font-semibold">Dépôt</th>
                    <th className="py-2 pr-3 font-semibold">Adresse</th>
                    <th className="py-2 pr-3 font-semibold">GPS</th>
                    <th className="py-2 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(depots.data ?? []).map((depot) => (
                    <tr
                      key={depot.id}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="py-2.5 pr-3 font-medium text-slate-700">
                        {depot.nom}
                      </td>
                      <td className="max-w-56 truncate py-2.5 pr-3 text-slate-600">
                        {depot.adresse ?? '—'}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[10px] text-slate-500">
                        {depot.latitude.toFixed(4)} / {depot.longitude.toFixed(4)}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => ouvrirEditionDepot(depot)}
                            className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100"
                          >
                            Modifier
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void supprimerDepot(depot)
                            }}
                            disabled={depotBusy}
                            className="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  )
}

import { useMemo, useState } from 'react'

import { agentApiRoutes, type ProduitAgent } from '../../api/agent'
import { getErrorMessage } from '../../api/errors'
import { FiltreCatalogue } from '../FiltreCatalogue'
import { FormAlert } from '../FormAlert'
import { filtrerProduits } from '../../utils/catalogue'
import { lirePosition, type Coordonnees } from '../../utils/geolocation'
import { formatFcfa } from '../../utils/format'

interface VenteFormProps {
  produits: ProduitAgent[]
  depots: Array<{ id: number; nom: string }>
  onSaved: () => void
}

/** Saisie d'une vente multi-lignes avec capture GPS facultative. */
export function VenteForm({ produits, depots, onSaved }: VenteFormProps) {
  const [telephone, setTelephone] = useState('')
  const [depotId, setDepotId] = useState('')
  const [quantites, setQuantites] = useState<Record<number, number>>({})
  const [recherche, setRecherche] = useState('')
  const [typeChoisi, setTypeChoisi] = useState<string | null>(null)
  const [coordonnees, setCoordonnees] = useState<Coordonnees | null>(null)
  const [localisationEnCours, setLocalisationEnCours] = useState(false)
  const [envoiEnCours, setEnvoiEnCours] = useState(false)
  const [gpsErreur, setGpsErreur] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [succes, setSucces] = useState<string | null>(null)

  const lignes = useMemo(
    () =>
      Object.entries(quantites).flatMap(([id, quantite]) => {
        const produit = produits.find((p) => p.id === Number(id))
        return produit ? [{ produit, quantite }] : []
      }),
    [quantites, produits],
  )
  const produitsFiltres = useMemo(
    () => filtrerProduits(produits, recherche, typeChoisi),
    [produits, recherche, typeChoisi],
  )
  const total = lignes.reduce(
    (somme, ligne) => somme + ligne.produit.prix * ligne.quantite,
    0,
  )

  function ajusterQuantite(produitId: number, delta: number): void {
    setQuantites((courantes) => {
      const suivante = Math.max(0, (courantes[produitId] ?? 0) + delta)
      const copie = { ...courantes }
      if (suivante === 0) delete copie[produitId]
      else copie[produitId] = suivante
      return copie
    })
  }

  async function capturerGps(): Promise<void> {
    setLocalisationEnCours(true)
    setGpsErreur(null)
    try {
      setCoordonnees(await lirePosition())
    } catch (capture) {
      setCoordonnees(null)
      setGpsErreur(getErrorMessage(capture, 'Capture GPS impossible.'))
    } finally {
      setLocalisationEnCours(false)
    }
  }

  async function enregistrer(): Promise<void> {
    setErreur(null)
    setSucces(null)
    if (!telephone.trim()) {
      setErreur('Renseignez le téléphone du client.')
      return
    }
    if (lignes.length === 0) {
      setErreur('Ajoutez au moins une boisson.')
      return
    }

    setEnvoiEnCours(true)
    try {
      const vente = await agentApiRoutes.creerVente({
        client_telephone: telephone.trim(),
        point_depot_id: depotId ? Number(depotId) : null,
        latitude: coordonnees?.latitude ?? null,
        longitude: coordonnees?.longitude ?? null,
        montant_percu: total,
        lignes: lignes.map(({ produit, quantite }) => ({
          produit_id: produit.id,
          quantite,
        })),
      })
      setSucces(`Vente #${vente.id} enregistrée.`)
      setTelephone('')
      setDepotId('')
      setQuantites({})
      setCoordonnees(null)
      onSaved()
    } catch (envoi) {
      setErreur(getErrorMessage(envoi, 'Enregistrement de la vente impossible.'))
    } finally {
      setEnvoiEnCours(false)
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Saisir une vente</h2>

      <label className="mt-3 block text-xs text-slate-500">
        Téléphone client
        <input
          type="tel"
          value={telephone}
          onChange={(event) => setTelephone(event.target.value)}
          placeholder="90000000"
          className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
        />
      </label>

      {depots.length > 0 ? (
        <label className="mt-3 block text-xs text-slate-500">
          Point de dépôt
          <select
            value={depotId}
            onChange={(event) => setDepotId(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-800 outline-none"
          >
            <option value="">Non précisé</option>
            {depots.map((depot) => (
              <option key={depot.id} value={depot.id}>
                {depot.nom}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <p className="mt-4 text-xs font-semibold text-slate-700">Boissons</p>
      <FiltreCatalogue
        produits={produits}
        recherche={recherche}
        onRecherche={setRecherche}
        type={typeChoisi}
        onType={setTypeChoisi}
        resultats={produitsFiltres.length}
      />
      <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
        {produits.length === 0 ? (
          <p className="text-xs text-slate-400">Chargement du catalogue…</p>
        ) : produitsFiltres.length === 0 ? (
          <p className="text-xs text-slate-400">Aucune boisson trouvée.</p>
        ) : (
          produitsFiltres.map((produit) => {
            const quantite = quantites[produit.id] ?? 0
            return (
              <div
                key={produit.id}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-slate-700">
                    {produit.nom}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {formatFcfa(produit.prix)}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`Retirer ${produit.nom}`}
                  onClick={() => ajusterQuantite(produit.id, -1)}
                  disabled={quantite === 0}
                  className="h-7 w-7 rounded-lg border border-slate-300 text-slate-600 disabled:opacity-40"
                >
                  −
                </button>
                <span className="w-5 text-center font-semibold">{quantite}</span>
                <button
                  type="button"
                  aria-label={`Ajouter ${produit.nom}`}
                  onClick={() => ajusterQuantite(produit.id, 1)}
                  className="h-7 w-7 rounded-lg bg-brand-600 text-white"
                >
                  +
                </button>
              </div>
            )
          })
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          void capturerGps()
        }}
        disabled={localisationEnCours}
        className="mt-4 w-full rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50 py-3 text-xs font-semibold text-brand-700 transition hover:bg-emerald-100 disabled:opacity-50"
      >
        {localisationEnCours
          ? 'Capture en cours…'
          : coordonnees
            ? 'Position capturée — recapturer'
            : 'Capturer la position GPS'}
      </button>
      {coordonnees ? (
        <p className="mt-2 text-[10px] text-slate-500">
          GPS : {coordonnees.latitude.toFixed(5)} /{' '}
          {coordonnees.longitude.toFixed(5)}
        </p>
      ) : null}
      {gpsErreur ? (
        <div className="mt-2">
          <FormAlert variant="error">{gpsErreur}</FormAlert>
        </div>
      ) : null}

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
        <span className="text-slate-500">Total</span>
        <strong>{formatFcfa(total)}</strong>
      </div>

      {erreur ? (
        <div className="mt-3">
          <FormAlert variant="error">{erreur}</FormAlert>
        </div>
      ) : null}
      {succes ? (
        <div className="mt-3">
          <FormAlert variant="info">{succes}</FormAlert>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => {
          void enregistrer()
        }}
        disabled={envoiEnCours}
        className="mt-3 w-full rounded-xl bg-accent-500 py-3 text-sm font-bold text-white transition hover:bg-accent-600 disabled:opacity-50"
      >
        {envoiEnCours ? 'Enregistrement…' : 'Enregistrer la vente'}
      </button>
    </section>
  )
}

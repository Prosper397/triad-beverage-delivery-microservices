import { useMemo, useState, type FormEvent } from 'react'

import { getErrorMessage } from '../api/errors'
import { managerApiRoutes, type ProduitGestion } from '../api/manager'
import { AdminStatCard } from '../components/admin/AdminStatCard'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import {
  EmptyHint,
  SectionError,
  Skeleton,
} from '../components/dashboard/DashboardStates'
import { FormAlert } from '../components/FormAlert'
import { useManagerResource } from '../hooks/useManagerResource'
import { formatFcfa } from '../utils/format'

const CARD = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm'
const INPUT =
  'w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100'

const DEFAULT_TYPES = ['soda', 'jus', 'biere', 'eau']

export function ProduitsPage() {
  const produits = useManagerResource(managerApiRoutes.produits)

  const [editing, setEditing] = useState<ProduitGestion | null>(null)
  const [nom, setNom] = useState('')
  const [type, setType] = useState('soda')
  const [prix, setPrix] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const types = useMemo(() => {
    const connus = new Set(DEFAULT_TYPES)
    for (const produit of produits.data ?? []) connus.add(produit.type)
    return Array.from(connus).sort()
  }, [produits.data])

  const stats = useMemo(() => {
    const liste = produits.data ?? []
    const total = liste.reduce((somme, produit) => somme + produit.prix, 0)
    return {
      total: liste.length,
      types: new Set(liste.map((produit) => produit.type)).size,
      prixMoyen: liste.length === 0 ? 0 : total / liste.length,
    }
  }, [produits.data])

  function reinitialiser() {
    setEditing(null)
    setNom('')
    setType('soda')
    setPrix('')
    setImageUrl('')
  }

  function ouvrirCreation() {
    reinitialiser()
    setError(null)
    setMessage(null)
  }

  function ouvrirEdition(produit: ProduitGestion) {
    setEditing(produit)
    setNom(produit.nom)
    setType(produit.type)
    setPrix(String(produit.prix))
    setImageUrl(produit.image_url ?? '')
    setError(null)
    setMessage(null)
  }

  async function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setMessage(null)

    const montant = Number(prix.replace(',', '.'))
    if (!nom.trim() || !type.trim()) {
      setError('Le nom et le type sont obligatoires.')
      return
    }
    if (!Number.isFinite(montant) || montant < 0) {
      setError('Le prix doit être un nombre positif.')
      return
    }

    setBusy(true)
    try {
      const payload = {
        nom: nom.trim(),
        type: type.trim(),
        prix: montant,
        image_url: imageUrl.trim() || null,
      }
      if (editing) {
        await managerApiRoutes.modifierProduit(editing.id, payload)
        setMessage('Produit mis à jour.')
      } else {
        await managerApiRoutes.creerProduit(payload)
        setMessage('Produit ajouté au catalogue.')
      }
      reinitialiser()
      await produits.reload()
    } catch (caught) {
      setError(getErrorMessage(caught, 'Enregistrement impossible.'))
    } finally {
      setBusy(false)
    }
  }

  async function supprimer(produit: ProduitGestion) {
    if (!window.confirm(`Supprimer « ${produit.nom} » du catalogue ?`)) return
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await managerApiRoutes.supprimerProduit(produit.id)
      if (editing?.id === produit.id) reinitialiser()
      setMessage('Produit supprimé.')
      await produits.reload()
    } catch (caught) {
      setError(getErrorMessage(caught, 'Suppression impossible.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardShell
      title="Produits"
      subtitle="Catalogue des boissons et tarifs"
    >
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <AdminStatCard
            label="Produits"
            value={String(stats.total)}
            hint="Références au catalogue"
          />
          <AdminStatCard
            label="Types"
            value={String(stats.types)}
            hint="Familles de boissons"
          />
          <AdminStatCard
            label="Prix moyen"
            value={formatFcfa(stats.prixMoyen)}
            hint="Toutes références"
          />
        </div>

        <section className={CARD}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {editing ? `Modifier « ${editing.nom} »` : 'Ajouter un produit'}
              </h2>
              <p className="text-[11px] text-slate-400">
                Le catalogue est partagé avec les espaces client et agent.
              </p>
            </div>
            {editing ? (
              <button
                type="button"
                onClick={ouvrirCreation}
                className="text-[11px] font-semibold text-brand-600 underline"
              >
                Annuler la modification
              </button>
            ) : null}
          </div>

          <form onSubmit={enregistrer} className="mt-3 grid gap-3 sm:grid-cols-4">
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Nom
              </span>
              <input
                type="text"
                required
                maxLength={120}
                value={nom}
                onChange={(event) => setNom(event.target.value)}
                placeholder="Coca-Cola 33cl"
                className={INPUT}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Type
              </span>
              <input
                type="text"
                required
                maxLength={60}
                list="types-produits"
                value={type}
                onChange={(event) => setType(event.target.value)}
                className={INPUT}
              />
              <datalist id="types-produits">
                {types.map((valeur) => (
                  <option key={valeur} value={valeur} />
                ))}
              </datalist>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Prix (FCFA)
              </span>
              <input
                type="number"
                required
                min={0}
                max={1_000_000}
                step="0.01"
                value={prix}
                onChange={(event) => setPrix(event.target.value)}
                placeholder="400"
                className={INPUT}
              />
            </label>

            <label className="block sm:col-span-4">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Image du produit (chemin ou URL https)
              </span>
              <input
                type="text"
                maxLength={500}
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
                placeholder="/images/produits/soda-cola.webp"
                className={INPUT}
              />
              <span className="mt-1 block text-[10px] text-slate-400">
                Laissez vide pour utiliser l’image par défaut du catalogue.
              </span>
            </label>

            <div className="sm:col-span-4">
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy
                  ? 'Enregistrement…'
                  : editing
                    ? 'Enregistrer les modifications'
                    : 'Ajouter le produit'}
              </button>
            </div>
          </form>

          {message ? (
            <div className="mt-3">
              <FormAlert variant="info">{message}</FormAlert>
            </div>
          ) : null}
          {error ? (
            <div className="mt-3">
              <FormAlert variant="error">{error}</FormAlert>
            </div>
          ) : null}
        </section>

        <section className={CARD}>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Catalogue</h2>
            <p className="text-[11px] text-slate-400">
              Modifier un prix ou retirer une référence
            </p>
          </div>

          {produits.error && !produits.data ? (
            <div className="mt-4">
              <SectionError
                message={produits.error}
                onRetry={() => {
                  void produits.reload()
                }}
              />
            </div>
          ) : produits.loading && !produits.data ? (
            <div className="mt-4 space-y-2">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="h-10 w-full" />
              ))}
            </div>
          ) : (produits.data ?? []).length === 0 ? (
            <EmptyHint>Aucun produit au catalogue.</EmptyHint>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wide text-slate-400">
                    <th className="py-2 pr-3 font-semibold">Produit</th>
                    <th className="py-2 pr-3 font-semibold">Type</th>
                    <th className="py-2 pr-3 text-right font-semibold">Prix</th>
                    <th className="py-2 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(produits.data ?? []).map((produit) => (
                    <tr
                      key={produit.id}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="py-2.5 pr-3 font-medium text-slate-700">
                        {produit.nom}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {produit.type}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold text-slate-800">
                        {formatFcfa(produit.prix)}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => ouvrirEdition(produit)}
                            className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100"
                          >
                            Modifier
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void supprimer(produit)
                            }}
                            disabled={busy}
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

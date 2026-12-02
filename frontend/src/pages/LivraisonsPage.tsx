import { useMemo, useState } from 'react'

import { managerApiRoutes } from '../api/manager'
import { AdminStatCard } from '../components/admin/AdminStatCard'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import {
  EmptyHint,
  SectionError,
  Skeleton,
} from '../components/dashboard/DashboardStates'
import { useManagerResource } from '../hooks/useManagerResource'
import { downloadSalesCsv } from '../utils/csv'
import {
  formatDateTime,
  formatFcfa,
  SALE_STATUS_CLASSES,
  SALE_STATUS_LABELS,
} from '../utils/format'

const CARD = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm'

const STATUS_FILTERS = [
  { value: 'tous', label: 'Toutes' },
  { value: 'en_attente', label: 'En attente' },
  { value: 'en_cours', label: 'En cours' },
  { value: 'livree', label: 'Livrées' },
] as const

export function LivraisonsPage() {
  const ventes = useManagerResource(managerApiRoutes.sales)
  const [statut, setStatut] = useState<string>('tous')
  const [recherche, setRecherche] = useState('')

  const lignes = useMemo(() => {
    const terme = recherche.trim().toLowerCase()
    return (ventes.data ?? []).filter((vente) => {
      if (statut !== 'tous' && vente.statut !== statut) return false
      if (!terme) return true
      return [
        String(vente.id),
        vente.client_telephone,
        vente.agent ?? '',
        vente.point_depot ?? '',
      ].some((valeur) => valeur.toLowerCase().includes(terme))
    })
  }, [ventes.data, statut, recherche])

  const stats = useMemo(() => {
    const toutes = ventes.data ?? []
    return {
      total: toutes.length,
      enCours: toutes.filter((vente) => vente.statut === 'en_cours').length,
      livrees: toutes.filter((vente) => vente.statut === 'livree').length,
      chiffreAffaires: toutes
        .filter((vente) => vente.statut === 'livree')
        .reduce((total, vente) => total + vente.montant_percu, 0),
    }
  }, [ventes.data])

  return (
    <DashboardShell
      title="Livraisons"
      subtitle="Suivi des commandes, de la prise en charge à la livraison"
    >
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            label="Livraisons"
            value={String(stats.total)}
            hint="200 dernières"
          />
          <AdminStatCard
            label="En cours"
            value={String(stats.enCours)}
            hint="Tournées actives"
          />
          <AdminStatCard
            label="Livrées"
            value={String(stats.livrees)}
            hint="Historique affiché"
          />
          <AdminStatCard
            label="Chiffre d’affaires"
            value={formatFcfa(stats.chiffreAffaires)}
            hint="Livraisons livrées"
          />
        </div>

        <section className={CARD}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Toutes les livraisons
              </h2>
              <p className="text-[11px] text-slate-400">
                {lignes.length} résultat{lignes.length > 1 ? 's' : ''} affiché
                {lignes.length > 1 ? 's' : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadSalesCsv(lignes)}
              disabled={lignes.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Exporter en CSV
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
              {STATUS_FILTERS.map((filtre) => (
                <button
                  key={filtre.value}
                  type="button"
                  onClick={() => setStatut(filtre.value)}
                  aria-pressed={statut === filtre.value}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    statut === filtre.value
                      ? 'bg-white text-brand-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {filtre.label}
                </button>
              ))}
            </div>
            <input
              type="search"
              value={recherche}
              onChange={(event) => setRecherche(event.target.value)}
              placeholder="N° commande, téléphone, agent, dépôt…"
              className="min-w-52 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </div>

          {ventes.error && !ventes.data ? (
            <div className="mt-4">
              <SectionError
                message={ventes.error}
                onRetry={() => {
                  void ventes.reload()
                }}
              />
            </div>
          ) : ventes.loading && !ventes.data ? (
            <div className="mt-4 space-y-2">
              {[0, 1, 2, 3, 4].map((index) => (
                <Skeleton key={index} className="h-9 w-full" />
              ))}
            </div>
          ) : lignes.length === 0 ? (
            <EmptyHint>Aucune livraison ne correspond aux filtres.</EmptyHint>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wide text-slate-400">
                    <th className="py-2 pr-3 font-semibold">N°</th>
                    <th className="py-2 pr-3 font-semibold">Date</th>
                    <th className="py-2 pr-3 font-semibold">Client</th>
                    <th className="py-2 pr-3 font-semibold">Agent</th>
                    <th className="py-2 pr-3 font-semibold">Dépôt</th>
                    <th className="py-2 pr-3 text-right font-semibold">Qté</th>
                    <th className="py-2 pr-3 text-right font-semibold">Montant</th>
                    <th className="py-2 pr-3 font-semibold">GPS</th>
                    <th className="py-2 font-semibold">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {lignes.map((vente) => (
                    <tr
                      key={vente.id}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-500">
                        #{vente.id}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-500">
                        {formatDateTime(vente.date_heure)}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {vente.client_telephone}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-700">
                        {vente.agent ?? 'Non assigné'}
                      </td>
                      <td className="max-w-52 py-2.5 pr-3 text-slate-600">
                        <span className="block font-medium text-slate-700">
                          {vente.point_depot ?? '—'}
                        </span>
                        <span className="block truncate text-[10px] text-slate-400">
                          {vente.adresse ?? ''}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-right text-slate-600">
                        {vente.quantite}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold text-slate-800">
                        {formatFcfa(vente.montant_percu)}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[10px] text-slate-500">
                        {vente.latitude !== null && vente.longitude !== null
                          ? `${vente.latitude.toFixed(4)} / ${vente.longitude.toFixed(4)}`
                          : '—'}
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            SALE_STATUS_CLASSES[vente.statut] ??
                            'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {SALE_STATUS_LABELS[vente.statut] ?? vente.statut}
                        </span>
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

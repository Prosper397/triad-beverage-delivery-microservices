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
import { formatDate, formatDateTime, formatFcfa } from '../utils/format'

const CARD = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm'

export function ClientsPage() {
  const clients = useManagerResource(managerApiRoutes.clients)
  const [recherche, setRecherche] = useState('')

  const lignes = useMemo(() => {
    const terme = recherche.trim().toLowerCase()
    const liste = clients.data ?? []
    if (!terme) return liste
    return liste.filter((client) =>
      [client.nom, client.telephone].some((valeur) =>
        valeur.toLowerCase().includes(terme),
      ),
    )
  }, [clients.data, recherche])

  const stats = useMemo(() => {
    const liste = clients.data ?? []
    return {
      total: liste.length,
      commandes: liste.reduce((total, client) => total + client.nb_commandes, 0),
      visite3d: liste.filter((client) => client.visite_3d_debloquee).length,
      chiffreAffaires: liste.reduce(
        (total, client) => total + client.chiffre_affaires,
        0,
      ),
    }
  }, [clients.data])

  return (
    <DashboardShell
      title="Clients"
      subtitle="Comptes clients, commandes et visites 360°"
    >
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            label="Clients"
            value={String(stats.total)}
            hint="Comptes enregistrés"
          />
          <AdminStatCard
            label="Commandes"
            value={String(stats.commandes)}
            hint="Toutes périodes"
          />
          <AdminStatCard
            label="Visite 360°"
            value={String(stats.visite3d)}
            hint="Accès débloqués"
          />
          <AdminStatCard
            label="Chiffre d’affaires"
            value={formatFcfa(stats.chiffreAffaires)}
            hint="Commandes livrées"
          />
        </div>

        <section className={CARD}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Base clients
              </h2>
              <p className="text-[11px] text-slate-400">
                {lignes.length} client{lignes.length > 1 ? 's' : ''} affiché
                {lignes.length > 1 ? 's' : ''}
              </p>
            </div>
            <input
              type="search"
              value={recherche}
              onChange={(event) => setRecherche(event.target.value)}
              placeholder="Nom ou téléphone…"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 sm:w-64"
            />
          </div>

          {clients.error && !clients.data ? (
            <div className="mt-4">
              <SectionError
                message={clients.error}
                onRetry={() => {
                  void clients.reload()
                }}
              />
            </div>
          ) : clients.loading && !clients.data ? (
            <div className="mt-4 space-y-2">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="h-10 w-full" />
              ))}
            </div>
          ) : lignes.length === 0 ? (
            <EmptyHint>Aucun client ne correspond à la recherche.</EmptyHint>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wide text-slate-400">
                    <th className="py-2 pr-3 font-semibold">Client</th>
                    <th className="py-2 pr-3 font-semibold">Téléphone</th>
                    <th className="py-2 pr-3 text-right font-semibold">Commandes</th>
                    <th className="py-2 pr-3 text-right font-semibold">
                      Chiffre d’affaires
                    </th>
                    <th className="py-2 pr-3 font-semibold">Visite 360°</th>
                    <th className="py-2 pr-3 font-semibold">Inscrit le</th>
                    <th className="py-2 font-semibold">Dernière commande</th>
                  </tr>
                </thead>
                <tbody>
                  {lignes.map((client) => (
                    <tr
                      key={client.id}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="py-2.5 pr-3 font-medium text-slate-700">
                        {client.nom}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {client.telephone}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-slate-600">
                        {client.nb_commandes}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold text-slate-800">
                        {formatFcfa(client.chiffre_affaires)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            client.visite_3d_debloquee
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {client.visite_3d_debloquee ? 'Débloquée' : 'Non'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-500">
                        {formatDate(client.cree_le)}
                      </td>
                      <td className="py-2.5 text-slate-500">
                        {formatDateTime(client.derniere_commande)}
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

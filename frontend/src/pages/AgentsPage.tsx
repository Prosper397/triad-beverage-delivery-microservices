import { useMemo } from 'react'

import { managerApiRoutes } from '../api/manager'
import { AdminStatCard } from '../components/admin/AdminStatCard'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import {
  EmptyHint,
  SectionError,
  Skeleton,
} from '../components/dashboard/DashboardStates'
import { useManagerResource } from '../hooks/useManagerResource'
import { formatDateTime, formatFcfa } from '../utils/format'

const CARD = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm'

export function AgentsPage() {
  const agents = useManagerResource(managerApiRoutes.agents)

  const stats = useMemo(() => {
    const liste = agents.data ?? []
    return {
      total: liste.length,
      livrees: liste.reduce((total, agent) => total + agent.ventes_livrees, 0),
      enCours: liste.reduce(
        (total, agent) => total + agent.livraisons_en_cours,
        0,
      ),
      chiffreAffaires: liste.reduce(
        (total, agent) => total + agent.chiffre_affaires,
        0,
      ),
    }
  }, [agents.data])

  return (
    <DashboardShell
      title="Agents"
      subtitle="Performance et activité des commerciaux"
    >
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            label="Agents"
            value={String(stats.total)}
            hint="Comptes agent enregistrés"
          />
          <AdminStatCard
            label="Livraisons livrées"
            value={String(stats.livrees)}
            hint="Toutes périodes"
          />
          <AdminStatCard
            label="En cours"
            value={String(stats.enCours)}
            hint="Tournées actives"
          />
          <AdminStatCard
            label="Chiffre d’affaires"
            value={formatFcfa(stats.chiffreAffaires)}
            hint="Montant perçu cumulé"
          />
        </div>

        <section className={CARD}>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Équipe commerciale
            </h2>
            <p className="text-[11px] text-slate-400">
              Classement par chiffre d’affaires livré
            </p>
          </div>

          {agents.error && !agents.data ? (
            <div className="mt-4">
              <SectionError
                message={agents.error}
                onRetry={() => {
                  void agents.reload()
                }}
              />
            </div>
          ) : agents.loading && !agents.data ? (
            <div className="mt-4 space-y-2">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="h-10 w-full" />
              ))}
            </div>
          ) : (agents.data ?? []).length === 0 ? (
            <EmptyHint>Aucun agent enregistré.</EmptyHint>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wide text-slate-400">
                    <th className="py-2 pr-3 font-semibold">Rang</th>
                    <th className="py-2 pr-3 font-semibold">Agent</th>
                    <th className="py-2 pr-3 font-semibold">Téléphone</th>
                    <th className="py-2 pr-3 text-right font-semibold">Livrées</th>
                    <th className="py-2 pr-3 text-right font-semibold">En cours</th>
                    <th className="py-2 pr-3 text-right font-semibold">
                      Chiffre d’affaires
                    </th>
                    <th className="py-2 font-semibold">Dernière livraison</th>
                  </tr>
                </thead>
                <tbody>
                  {(agents.data ?? []).map((agent, index) => (
                    <tr
                      key={agent.id}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-400">
                        {index + 1}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-700">
                        {agent.nom}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {agent.telephone}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-slate-600">
                        {agent.ventes_livrees}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-slate-600">
                        {agent.livraisons_en_cours}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold text-slate-800">
                        {formatFcfa(agent.chiffre_affaires)}
                      </td>
                      <td className="py-2.5 text-slate-500">
                        {formatDateTime(agent.derniere_livraison)}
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

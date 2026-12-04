import type { Sale } from '../../api/manager'
import { downloadSalesCsv } from '../../utils/csv'
import {
  formatDateTime,
  formatFcfa,
  SALE_STATUS_CLASSES,
  SALE_STATUS_LABELS,
} from '../../utils/format'
import { EmptyHint, SectionError, Skeleton } from './DashboardStates'

interface RecentSalesTableProps {
  sales: Sale[] | null
  loading: boolean
  error: string | null
  onRetry: () => void
}

const MAX_ROWS = 10

export function RecentSalesTable({
  sales,
  loading,
  error,
  onRetry,
}: RecentSalesTableProps) {
  const rows = (sales ?? []).slice(0, MAX_ROWS)
  const total = sales?.length ?? 0

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Dernières livraisons
          </h2>
          <p className="text-[11px] text-slate-400">
            Agent, client, position et montant
          </p>
        </div>
        <button
          type="button"
          onClick={() => downloadSalesCsv(sales ?? [])}
          disabled={total === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Exporter en CSV
        </button>
      </div>

      {error && !sales ? (
        <div className="mt-4">
          <SectionError message={error} onRetry={onRetry} />
        </div>
      ) : loading && !sales ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3, 4].map((index) => (
            <Skeleton key={index} className="h-9 w-full" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyHint>Aucune livraison enregistrée pour le moment.</EmptyHint>
      ) : (
        <>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wide text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Agent</th>
                  <th className="py-2 pr-3 font-semibold">Téléphone client</th>
                  <th className="py-2 pr-3 font-semibold">Adresse / dépôt</th>
                  <th className="py-2 pr-3 font-semibold">GPS (lat / long)</th>
                  <th className="py-2 pr-3 text-right font-semibold">Qté</th>
                  <th className="py-2 pr-3 text-right font-semibold">Montant</th>
                  <th className="py-2 pr-3 font-semibold">Heure</th>
                  <th className="py-2 font-semibold">Statut</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((sale) => (
                  <tr
                    key={sale.id}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <td className="py-2.5 pr-3 font-medium text-slate-700">
                      {sale.agent ?? 'Non assigné'}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">
                      {sale.client_telephone}
                    </td>
                    <td className="max-w-52 py-2.5 pr-3 text-slate-600">
                      <span className="block font-medium text-slate-700">
                        {sale.point_depot ?? '—'}
                      </span>
                      <span className="block truncate text-[10px] text-slate-400">
                        {sale.adresse ?? ''}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[10px] text-slate-500">
                      {sale.latitude !== null && sale.longitude !== null
                        ? `${sale.latitude.toFixed(4)} / ${sale.longitude.toFixed(4)}`
                        : '—'}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-slate-600">
                      {sale.quantite}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-semibold text-slate-800">
                      {formatFcfa(sale.montant_percu)}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-500">
                      {formatDateTime(sale.date_heure)}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          SALE_STATUS_CLASSES[sale.statut] ??
                          'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {SALE_STATUS_LABELS[sale.statut] ?? sale.statut}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            {total > MAX_ROWS
              ? `${MAX_ROWS} dernières ventes sur ${total}`
              : `${total} vente${total > 1 ? 's' : ''}`}
          </p>
        </>
      )}
    </section>
  )
}

import type { Sale } from '../../api/manager'
import { formatDateTime, formatFcfa } from '../../utils/format'
import { StatusBadge } from '../ui/Badge'
import type { Column } from '../ui/DataTable'

/**
 * Colonnes partagées par le tableau de bord et la page Livraisons. Statut et
 * montant viennent en premier : ils restent visibles sans défiler sur mobile.
 */
export const VENTES_COLUMNS: ReadonlyArray<Column<Sale>> = [
  {
    key: 'id',
    header: 'N°',
    sortValue: (vente) => vente.id,
    render: (vente) => <span className="font-semibold text-slate-900">#{vente.id}</span>,
  },
  {
    key: 'date',
    header: 'Date',
    sortValue: (vente) => vente.date_heure,
    render: (vente) => (
      <span className="whitespace-nowrap">{formatDateTime(vente.date_heure)}</span>
    ),
  },
  {
    key: 'statut',
    header: 'Statut',
    sortValue: (vente) => vente.statut,
    render: (vente) => <StatusBadge statut={vente.statut} />,
  },
  {
    key: 'montant',
    header: 'Montant',
    align: 'right',
    sortValue: (vente) => vente.montant_percu,
    render: (vente) => (
      <span className="whitespace-nowrap font-semibold text-slate-900">
        {formatFcfa(vente.montant_percu)}
      </span>
    ),
  },
  {
    key: 'client',
    header: 'Client',
    sortValue: (vente) => vente.client_telephone,
    render: (vente) => <span className="whitespace-nowrap">{vente.client_telephone}</span>,
  },
  {
    key: 'agent',
    header: 'Agent',
    sortValue: (vente) => vente.agent,
    render: (vente) => (
      <span className="whitespace-nowrap">{vente.agent ?? 'Non assigné'}</span>
    ),
  },
  {
    key: 'depot',
    header: 'Point de dépôt',
    sortValue: (vente) => vente.point_depot,
    render: (vente) => (
      <span className="block max-w-56">
        <span className="block text-slate-900">{vente.point_depot ?? '—'}</span>
        {vente.adresse ? (
          <span className="block truncate text-xs text-slate-600">{vente.adresse}</span>
        ) : null}
      </span>
    ),
  },
  {
    key: 'quantite',
    header: 'Quantité',
    align: 'right',
    sortValue: (vente) => vente.quantite,
    render: (vente) => vente.quantite,
  },
  {
    key: 'gps',
    header: 'Position (carte)',
    render: (vente) =>
      vente.latitude !== null && vente.longitude !== null ? (
        <span className="whitespace-nowrap font-mono text-xs">
          {vente.latitude.toFixed(4)} / {vente.longitude.toFixed(4)}
        </span>
      ) : (
        '—'
      ),
  },
]

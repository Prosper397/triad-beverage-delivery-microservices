import { MapPinOff, Store, UserRoundX } from 'lucide-react'

import { StatusBadge } from '@/components/livraisons/StatusBadge'
import type { Column } from '@/components/ui/DataTable'
import { NonRenseigne } from '@/components/ui/NonRenseigne'
import type { Sale } from '@/types'
import { formatDateTime, formatFcfa } from '@/utils/format'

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
    key: 'date',
    header: 'Date',
    sortValue: (vente) => vente.date_heure,
    render: (vente) => (
      <span className="whitespace-nowrap">{formatDateTime(vente.date_heure)}</span>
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
    render: (vente) =>
      vente.agent ? (
        <span className="whitespace-nowrap">{vente.agent}</span>
      ) : (
        <NonRenseigne icon={UserRoundX} raison="Aucun agent n’a encore pris cette commande">
          Non assigné
        </NonRenseigne>
      ),
  },
  {
    key: 'depot',
    header: 'Point de dépôt',
    sortValue: (vente) => vente.point_depot,
    // Une commande client a toujours un dépôt : seule une vente directe peut en manquer.
    render: (vente) =>
      vente.point_depot ? (
        <span className="block max-w-56">
          <span className="block text-slate-900">{vente.point_depot}</span>
          {vente.adresse ? (
            <span className="block truncate text-xs text-slate-600">{vente.adresse}</span>
          ) : null}
        </span>
      ) : (
        <NonRenseigne icon={Store} raison="Vente directe saisie sans dépôt">
          Non renseigné
        </NonRenseigne>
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
        <span className="whitespace-nowrap text-xs">
          {vente.latitude.toFixed(4)} / {vente.longitude.toFixed(4)}
        </span>
      ) : (
        <NonRenseigne icon={MapPinOff} raison="Position non ajoutée lors de la saisie de la vente">
          GPS non capturé
        </NonRenseigne>
      ),
  },
]

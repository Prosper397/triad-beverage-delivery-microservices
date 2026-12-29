import type { Sale } from '../api/manager'

import { formatDateTime, SALE_STATUS_LABELS } from './format'

function escapeCell(value: string | number | null): string {
  const text = value === null || value === undefined ? '' : String(value)
  return `"${text.replace(/"/g, '""')}"`
}

/** Exporte les ventes affichées en CSV séparé par `;` (compatible Excel FR). */
export function downloadSalesCsv(sales: Sale[]): void {
  const header = [
    'Date',
    'Agent',
    'Téléphone client',
    'Point de dépôt',
    'Adresse',
    'Latitude',
    'Longitude',
    'Quantité',
    'Montant (FCFA)',
    'Statut',
  ]

  const rows = sales.map((sale) => [
    formatDateTime(sale.date_heure),
    sale.agent ?? 'Non assigné',
    sale.client_telephone,
    sale.point_depot ?? 'Non renseigné',
    sale.adresse,
    sale.latitude,
    sale.longitude,
    sale.quantite,
    sale.montant_percu,
    SALE_STATUS_LABELS[sale.statut] ?? sale.statut,
  ])

  const csv = `\uFEFF${[header, ...rows]
    .map((row) => row.map(escapeCell).join(';'))
    .join('\r\n')}`

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `triad-ventes-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

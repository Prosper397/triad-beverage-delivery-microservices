import { Inbox, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Card, CardHeader } from '@/components/ui/Card'
import { DataTable } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { ResourceView } from '@/components/ui/ResourceView'
import type { ApiResource } from '@/hooks/useApiResource'
import type { Sale } from '@/types'

import { ExportCsvButton } from './ExportCsvButton'
import { VENTES_COLUMNS } from './ventesColumns'

const MAX_ROWS = 10

export function RecentSalesTable({ sales }: { sales: ApiResource<Sale[]> }) {
  return (
    <Card>
      <CardHeader
        icon={Truck}
        title="Dernières livraisons"
        subtitle={
          <Link
            to="/manager/livraisons"
            className="inline-flex min-h-11 items-center text-brand-700 underline underline-offset-2 sm:min-h-0"
          >
            Voir toutes les livraisons
          </Link>
        }
        action={<ExportCsvButton ventes={sales.data} />}
      />
      <div className="mt-4">
        <ResourceView resource={sales}>
          {(ventes) => (
            <DataTable
              label="Dernières livraisons"
              rows={ventes.slice(0, MAX_ROWS)}
              columns={VENTES_COLUMNS}
              rowKey={(vente) => vente.id}
              minWidth="min-w-[62rem]"
              empty={
                <EmptyState icon={Inbox} title="Aucune livraison enregistrée">
                  Les commandes des clients apparaîtront ici.
                </EmptyState>
              }
            />
          )}
        </ResourceView>
      </div>
    </Card>
  )
}

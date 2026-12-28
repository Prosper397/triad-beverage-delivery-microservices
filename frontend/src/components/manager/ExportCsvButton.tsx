import { Download } from 'lucide-react'

import type { Sale } from '../../api/manager'
import { downloadSalesCsv } from '../../utils/csv'
import { Button } from '../ui/Button'
import { useToast } from '../ui/toastContext'

export function ExportCsvButton({ ventes }: { ventes: Sale[] }) {
  const toast = useToast()
  return (
    <Button
      variant="secondary"
      icon={Download}
      disabled={ventes.length === 0}
      onClick={() => {
        downloadSalesCsv(ventes)
        toast(`${ventes.length} livraison${ventes.length > 1 ? 's exportées' : ' exportée'} en CSV`)
      }}
    >
      Exporter en CSV
    </Button>
  )
}

import { Download } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/toastContext'
import type { Sale } from '@/types'

import { downloadSalesCsv } from '../csv'

/** `ventes` vaut null pendant le chargement. */
export function ExportCsvButton({ ventes }: { ventes: Sale[] | null }) {
  const toast = useToast()
  return (
    <div>
      <Button
        variant="secondary"
        icon={Download}
        loading={ventes === null}
        disabled={ventes?.length === 0}
        onClick={() => {
          if (!ventes) return
          downloadSalesCsv(ventes)
          toast(
            `Fichier Excel téléchargé (${ventes.length} livraison${ventes.length > 1 ? 's' : ''})`,
          )
        }}
      >
        Télécharger pour Excel
      </Button>
      {ventes?.length === 0 ? (
        <p className="mt-1 text-xs text-slate-600">Aucune livraison à télécharger.</p>
      ) : null}
    </div>
  )
}

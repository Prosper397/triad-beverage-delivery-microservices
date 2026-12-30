import { Ban, ReceiptText, RotateCw } from 'lucide-react'
import { useMemo, useState } from 'react'

import { clientApiRoutes } from '@/api'
import { StatusBadge } from '@/components/livraisons/StatusBadge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/Modal'
import { ResourceView } from '@/components/ui/ResourceView'
import { SkeletonList } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/toastContext'
import { useAction } from '@/hooks/useAction'
import type { ApiResource } from '@/hooks/useApiResource'
import type { Commande } from '@/types'
import { formatDateTime, formatFcfa } from '@/utils/format'

const APERCU = 6

interface CommandesCardProps {
  commandes: ApiResource<Commande[]>
  onAnnulee: () => void
}

export function CommandesCard({ commandes, onAnnulee }: CommandesCardProps) {
  const toast = useToast()
  const annulation = useAction('Annulation impossible.')
  const [aAnnuler, setAAnnuler] = useState<Commande | null>(null)
  const [tout, setTout] = useState(false)
  const triees = useMemo(
    () =>
      (commandes.data ?? []).toSorted((a, b) =>
        (b.date_heure ?? '').localeCompare(a.date_heure ?? ''),
      ),
    [commandes.data],
  )
  function fermer(): void {
    setAAnnuler(null)
    annulation.annuler()
  }

  async function confirmer(): Promise<void> {
    if (!aAnnuler) return
    await annulation.executer(async () => {
      await clientApiRoutes.annulerCommande(aAnnuler.id)
      setAAnnuler(null)
      toast(`Commande #${aAnnuler.id} annulée`)
      onAnnulee()
    })
  }

  const visibles = tout ? triees : triees.slice(0, APERCU)

  return (
    <Card id="commandes">
      <CardHeader
        icon={ReceiptText}
        title="Mes commandes"
        subtitle={commandes.data ? `${triees.length} au total` : undefined}
        action={
          <Button
            variant="secondary"
            size="sm"
            icon={RotateCw}
            loading={commandes.loading && commandes.data !== null}
            onClick={() => {
              void commandes.reload()
            }}
          >
            Actualiser
          </Button>
        }
      />
      <div className="mt-4">
        <ResourceView resource={commandes} skeleton={<SkeletonList rows={6} />}>
          {() =>
            triees.length === 0 ? (
              <EmptyState
                icon={ReceiptText}
                title="Aucune commande pour le moment"
                action={
                  <Button
                    variant="secondary"
                    onClick={() => document.getElementById('catalogue')?.scrollIntoView()}
                  >
                    Choisir des boissons
                  </Button>
                }
              >
                Vos commandes et leur statut apparaîtront ici.
              </EmptyState>
            ) : (
              <>
                <ul className="divide-y divide-line">
                  {visibles.map((commande) => (
                    <li
                      key={commande.id}
                      className="flex animate-fade flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">
                          Commande #{commande.id}
                        </p>
                        <p className="text-sm text-slate-600">
                          {formatDateTime(commande.date_heure)} ·{' '}
                          {commande.point_depot ?? 'Dépôt non renseigné'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        {commande.statut === 'en_attente' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={Ban}
                            aria-label={`Annuler la commande #${commande.id}`}
                            onClick={() => setAAnnuler(commande)}
                          >
                            Annuler
                          </Button>
                        ) : null}
                        <StatusBadge statut={commande.statut} />
                        <p className="min-w-24 text-right text-sm font-bold text-slate-900">
                          {formatFcfa(commande.montant_percu)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
                {triees.length > APERCU ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setTout((valeur) => !valeur)}
                    className="mt-2 w-full"
                  >
                    {tout ? 'Réduire' : `Voir les ${triees.length} commandes`}
                  </Button>
                ) : null}
              </>
            )
          }
        </ResourceView>
      </div>
      {aAnnuler ? (
        <ConfirmDialog
          title={`Annuler la commande #${aAnnuler.id} ?`}
          message="Elle ne sera pas livrée. Vous pourrez en passer une autre à tout moment."
          confirmLabel="Annuler la commande"
          cancelLabel="Garder la commande"
          busy={annulation.enCours}
          error={annulation.erreur}
          onConfirm={() => {
            void confirmer()
          }}
          onCancel={fermer}
        />
      ) : null}
    </Card>
  )
}

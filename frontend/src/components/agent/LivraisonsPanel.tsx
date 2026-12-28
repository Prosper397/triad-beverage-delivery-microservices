import { Check, Hand, Inbox, MapPinCheck, PackageCheck, Route, RotateCw } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { agentApiRoutes, type Livraison } from '../../api/agent'
import { getErrorMessage } from '../../api/errors'
import type { ApiResource } from '../../hooks/useApiResource'
import { formatDateTime, formatFcfa } from '../../utils/format'
import { lirePosition, type Coordonnees } from '../../utils/geolocation'
import { RetryError } from '../RetryError'
import { StatusBadge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { SkeletonList } from '../ui/Skeleton'
import { Tabs } from '../ui/Tabs'
import { useToast } from '../ui/toastContext'

import { LivraisonCard } from './LivraisonCard'

type Onglet = 'disponibles' | 'tournee' | 'terminees'

interface LivraisonsPanelProps {
  disponibles: ApiResource<Livraison[]>
  tournee: ApiResource<Livraison[]>
  terminees: ApiResource<Livraison[]>
  nomsProduits: ReadonlyMap<number, string>
  positionAgent: Coordonnees | null
  onChanged: () => Promise<void>
}

/** Affiche une ressource : erreur, attente, liste vide ou contenu. */
function Liste({
  ressource,
  vide,
  children,
}: {
  ressource: ApiResource<Livraison[]>
  vide: ReactNode
  children: (livraisons: Livraison[]) => ReactNode
}) {
  if (ressource.error && !ressource.data) {
    return (
      <RetryError
        message={ressource.error}
        onRetry={() => {
          void ressource.reload()
        }}
      />
    )
  }
  if (!ressource.data) return <SkeletonList rows={2} className="h-44" />
  if (ressource.data.length === 0) return vide
  return children(ressource.data)
}

export function LivraisonsPanel({
  disponibles,
  tournee,
  terminees,
  nomsProduits,
  positionAgent,
  onChanged,
}: LivraisonsPanelProps) {
  const toast = useToast()
  const [onglet, setOnglet] = useState<Onglet>('disponibles')
  const [enCours, setEnCours] = useState<number | null>(null)
  const [actualisation, setActualisation] = useState(false)
  const [echec, setEchec] = useState<{ livraisonId: number; message: string } | null>(null)

  async function executer(
    livraison: Livraison,
    action: () => Promise<unknown>,
    succes: string,
    prefixeErreur: string,
  ): Promise<void> {
    setEnCours(livraison.id)
    setEchec(null)
    try {
      await action()
      toast(succes)
      // Le bouton reste bloqué jusqu'à la mise à jour des listes.
      await onChanged()
    } catch (erreur) {
      setEchec({
        livraisonId: livraison.id,
        message: `${prefixeErreur} ${getErrorMessage(erreur, 'Réessayez.')}`,
      })
    } finally {
      setEnCours(null)
    }
  }

  const prendre = (livraison: Livraison) =>
    executer(
      livraison,
      () => agentApiRoutes.prendre(livraison.id),
      `Commande #${livraison.id} ajoutée à votre tournée`,
      'Prise en charge impossible.',
    )

  const livrer = (livraison: Livraison) =>
    executer(
      livraison,
      async () => {
        const { latitude, longitude } = await lirePosition()
        await agentApiRoutes.livrer(livraison.id, latitude, longitude)
      },
      `Livraison #${livraison.id} confirmée. Bravo !`,
      'La livraison n’est pas encore confirmée.',
    )

  const cartes = (livraisons: Livraison[], mode: 'prendre' | 'livrer') => (
    <>
      <p className="mb-3 text-sm text-slate-700">
        {mode === 'prendre'
          ? 'Choisissez une commande à livrer. Elle passera dans votre tournée.'
          : 'Une fois au point de dépôt, confirmez. Votre position sera vérifiée automatiquement.'}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {livraisons.map((livraison) => (
          <LivraisonCard
            key={livraison.id}
            livraison={livraison}
            nomsProduits={nomsProduits}
            positionAgent={positionAgent}
            actionLabel={mode === 'prendre' ? 'Prendre en charge' : 'Confirmer la livraison'}
            actionIcon={mode === 'prendre' ? Hand : MapPinCheck}
            variant={mode === 'prendre' ? 'primary' : 'accent'}
            busy={enCours === livraison.id}
            disabled={enCours !== null}
            erreur={echec?.livraisonId === livraison.id ? echec.message : null}
            onAction={(selection) => {
              void (mode === 'prendre' ? prendre(selection) : livrer(selection))
            }}
          />
        ))}
      </div>
    </>
  )

  return (
    <Card id="livraisons">
      <CardHeader
        icon={PackageCheck}
        title="Livraisons"
        action={
          <Button
            variant="secondary"
            size="sm"
            icon={RotateCw}
            loading={actualisation}
            onClick={() => {
              setActualisation(true)
              void onChanged().finally(() => setActualisation(false))
            }}
          >
            Actualiser
          </Button>
        }
      />
      <div className="mt-4">
        <Tabs<Onglet>
          label="Livraisons"
          value={onglet}
          onChange={setOnglet}
          tabs={[
            { value: 'disponibles', label: 'Disponibles', count: disponibles.data?.length },
            { value: 'tournee', label: 'Ma tournée', count: tournee.data?.length },
            // Sans compteur : l'API ne renvoie que les dix dernières.
            { value: 'terminees', label: 'Terminées' },
          ]}
        >
          {onglet === 'disponibles' ? (
            <Liste
              ressource={disponibles}
              vide={
                <EmptyState icon={Inbox} title="Aucune livraison disponible">
                  Les nouvelles commandes des clients apparaîtront ici.
                </EmptyState>
              }
            >
              {(livraisons) => cartes(livraisons, 'prendre')}
            </Liste>
          ) : onglet === 'tournee' ? (
            <Liste
              ressource={tournee}
              vide={
                <EmptyState
                  icon={Route}
                  title="Votre tournée est vide"
                  action={
                    <Button variant="secondary" onClick={() => setOnglet('disponibles')}>
                      Voir les livraisons disponibles
                    </Button>
                  }
                >
                  Prenez une livraison en charge pour commencer.
                </EmptyState>
              }
            >
              {(livraisons) => cartes(livraisons, 'livrer')}
            </Liste>
          ) : (
            <Liste
              ressource={terminees}
              vide={
                <EmptyState icon={Check} title="Aucune livraison terminée">
                  Vos livraisons terminées seront listées ici.
                </EmptyState>
              }
            >
              {(livraisons) => (
                <ul className="max-h-[28rem] divide-y divide-line overflow-y-auto">
                  {livraisons.map((livraison) => (
                    <li
                      key={livraison.id}
                      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">
                          #{livraison.id} · {livraison.client_telephone}
                        </p>
                        <p className="text-sm text-slate-600">
                          Commande du {formatDateTime(livraison.date_heure)}
                          {livraison.point_depot ? ` · ${livraison.point_depot}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge statut={livraison.statut} />
                        <p className="min-w-24 text-right text-sm font-bold text-slate-900">
                          {formatFcfa(livraison.montant_percu)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Liste>
          )}
        </Tabs>
      </div>
    </Card>
  )
}

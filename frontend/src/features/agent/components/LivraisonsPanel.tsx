import {
  Check,
  Hand,
  LocateFixed,
  Inbox,
  MapPinCheck,
  PackageCheck,
  Route,
  RotateCw,
} from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'

import { messagePlafond } from '@/api'
import { StatusBadge } from '@/components/livraisons/StatusBadge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { FormAlert } from '@/components/ui/FormAlert'
import { ResourceView } from '@/components/ui/ResourceView'
import { SkeletonGroup } from '@/components/ui/Skeleton'
import { Tabs } from '@/components/ui/Tabs'
import { useAction } from '@/hooks/useAction'
import type { ApiResource } from '@/hooks/useApiResource'
import type { Coordonnees, Livraison } from '@/types'
import { formatDateTime, formatFcfa } from '@/utils/format'
import { lirePosition } from '@/utils/geolocation'

import { useActionsLivraison } from '../hooks/useActionsLivraison'
import { LivraisonCard, LivraisonCardSkeleton } from './LivraisonCard'

type Onglet = 'disponibles' | 'tournee' | 'terminees'

interface LivraisonsPanelProps {
  disponibles: ApiResource<Livraison[]>
  tournee: ApiResource<Livraison[]>
  terminees: ApiResource<Livraison[]>
  nomsProduits: ReadonlyMap<number, string>
  positionAgent: Coordonnees | null
  onPosition: (position: Coordonnees) => void
  /** Livraisons en cours autorisées par agent ; null tant qu'il est inconnu. */
  plafond: number | null
  onChanged: () => Promise<void>
}

function Liste({
  ressource,
  vide,
  children,
}: {
  ressource: ApiResource<Livraison[]>
  vide: ReactNode
  children: (livraisons: Livraison[]) => ReactNode
}) {
  return (
    <ResourceView
      resource={ressource}
      skeleton={
        <SkeletonGroup className="grid gap-3 sm:grid-cols-2">
          <LivraisonCardSkeleton />
          <LivraisonCardSkeleton />
        </SkeletonGroup>
      }
    >
      {(livraisons) => (livraisons.length === 0 ? vide : children(livraisons))}
    </ResourceView>
  )
}

export function LivraisonsPanel({
  disponibles,
  tournee,
  terminees,
  nomsProduits,
  positionAgent,
  onPosition,
  plafond,
  onChanged,
}: LivraisonsPanelProps) {
  const [onglet, setOnglet] = useState<Onglet>('disponibles')
  const [actualisation, setActualisation] = useState(false)
  const conteneur = useRef<HTMLDivElement>(null)
  const { enCours, echec, prendre, livrer } = useActionsLivraison({
    disponibles,
    tournee,
    onChanged,
    // La carte change de liste avec son bouton : le focus revient sur l'onglet.
    onDeplacee: () =>
      conteneur.current?.querySelector<HTMLElement>('[role=tab][aria-selected=true]')?.focus(),
  })

  const plafondId = useId()
  const gps = useAction('Localisation impossible.')
  const nbEnCours = tournee.data?.filter(({ statut }) => statut === 'en_cours').length ?? 0
  const plafondAtteint = plafond !== null && nbEnCours >= plafond

  const cartes = (livraisons: Livraison[], mode: 'prendre' | 'livrer') => (
    <>
      <p className="mb-3 text-sm text-slate-700">
        {mode === 'prendre'
          ? 'Choisissez une commande à livrer. Elle passera dans votre tournée.'
          : 'Une fois chez le client, confirmez. Votre position sera vérifiée automatiquement.'}
      </p>
      {mode === 'prendre' ? (
        <div className="mb-3 space-y-3">
          {positionAgent ? (
            <p className="text-sm text-slate-600">
              Les commandes au dépôt le plus proche de vous sont en premier.
            </p>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              icon={LocateFixed}
              loading={gps.enCours}
              onClick={() => {
                void gps.executer(async () => onPosition(await lirePosition()))
              }}
            >
              Trier par proximité
            </Button>
          )}
          {gps.erreur ? <FormAlert variant="error">{gps.erreur}</FormAlert> : null}
          {plafondAtteint ? (
            <div id={plafondId}>
              <FormAlert variant="info">{messagePlafond(nbEnCours)}</FormAlert>
            </div>
          ) : null}
        </div>
      ) : null}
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
            disabled={enCours !== null || (mode === 'prendre' && plafondAtteint)}
            raisonId={mode === 'prendre' && plafondAtteint ? plafondId : undefined}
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
      <div ref={conteneur} className="mt-4">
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

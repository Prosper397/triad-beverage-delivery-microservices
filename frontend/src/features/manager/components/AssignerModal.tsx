import { Bike, UserRoundCheck } from 'lucide-react'
import { useState } from 'react'

import { managerApiRoutes } from '@/api'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { FormAlert } from '@/components/ui/FormAlert'
import { Modal } from '@/components/ui/Modal'
import { ResourceView } from '@/components/ui/ResourceView'
import { SkeletonList } from '@/components/ui/Skeleton'
import { useAction } from '@/hooks/useAction'
import { useApiResource } from '@/hooks/useApiResource'
import type { AgentGestion, Assignation, Sale } from '@/types'

interface AssignerModalProps {
  livraison: Sale
  onClose: () => void
  onAssigned: (assignation: Assignation) => void
}

const parCharge = (a: AgentGestion, b: AgentGestion) =>
  a.livraisons_en_cours - b.livraisons_en_cours || a.nom.localeCompare(b.nom, 'fr')

/** Choix de l'agent d'une livraison en attente, les moins chargés d'abord. */
export function AssignerModal({ livraison, onClose, onAssigned }: AssignerModalProps) {
  const agents = useApiResource(managerApiRoutes.agents)
  const parametres = useApiResource(managerApiRoutes.parametres)
  const plafond = parametres.data?.max_livraisons_en_cours ?? null
  const [choisi, setChoisi] = useState<number | null>(null)
  const { enCours, erreur, executer } = useAction('Assignation impossible.')

  function assigner(agentId: number): void {
    setChoisi(agentId)
    void executer(async () => onAssigned(await managerApiRoutes.assigner(livraison.id, agentId)))
  }

  return (
    <Modal title={`Assigner la livraison #${livraison.id}`} onClose={onClose}>
      <p className="mb-4 text-sm text-slate-700">
        {livraison.point_depot ?? 'Dépôt non renseigné'} · client {livraison.client_telephone}. Les
        agents les moins chargés sont en premier.
      </p>
      {erreur ? (
        <div className="mb-4">
          <FormAlert variant="error">{erreur}</FormAlert>
        </div>
      ) : null}
      <ResourceView resource={agents} skeleton={<SkeletonList rows={3} />}>
        {(liste) =>
          liste.length === 0 ? (
            <EmptyState icon={Bike} title="Aucun agent enregistré" />
          ) : (
            <ul aria-label="Agents" className="divide-y divide-line">
              {liste.toSorted(parCharge).map((agent) => (
                <li key={agent.id} className="flex flex-wrap items-center gap-3 py-3">
                  <Avatar nom={agent.nom} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{agent.nom}</p>
                    <p className="text-sm text-slate-600">
                      {agent.livraisons_en_cours} en cours
                      {plafond !== null && agent.livraisons_en_cours >= plafond ? (
                        <span className="font-semibold text-warning">
                          {' '}
                          · maximum conseillé atteint ({plafond})
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    icon={UserRoundCheck}
                    loading={enCours && choisi === agent.id}
                    disabled={enCours}
                    aria-label={`Assigner à ${agent.nom}`}
                    onClick={() => assigner(agent.id)}
                  >
                    Assigner
                  </Button>
                </li>
              ))}
            </ul>
          )
        }
      </ResourceView>
    </Modal>
  )
}

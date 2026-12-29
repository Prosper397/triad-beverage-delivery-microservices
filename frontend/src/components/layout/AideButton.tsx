import { CircleHelp } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import type { Role } from '@/types'

interface GuideContenu {
  titre: string
  etapes: ReadonlyArray<{ titre: string; texte: string }>
  astuces: ReadonlyArray<string>
}

const POINT_DE_DEPOT =
  'Le point de dépôt est l’endroit où la commande est préparée avant d’être livrée.'

const GUIDES: Record<Role, GuideContenu> = {
  client: {
    titre: 'Comment commander ?',
    etapes: [
      {
        titre: 'Choisissez vos boissons',
        texte: 'Appuyez sur + pour en ajouter, dans la limite du stock affiché sur chaque boisson.',
      },
      {
        titre: 'Choisissez un point de dépôt',
        texte: 'Le bouton « Trouver le plus proche » le fait pour vous.',
      },
      {
        titre: 'Vérifiez votre position',
        texte:
          'Autorisez votre téléphone à indiquer où vous êtes : la commande sera livrée à cet endroit.',
      },
      {
        titre: 'Validez la commande',
        texte: 'Suivez-la ensuite dans « Mes commandes » : En attente, En cours, puis Livrée.',
      },
    ],
    astuces: [
      POINT_DE_DEPOT,
      'Le stock dépend du point de dépôt : une boisson en rupture peut être disponible ailleurs.',
      'Une commande « En attente » peut encore être annulée dans « Mes commandes ».',
      'La recherche d’adresse et l’itinéraire sont facultatifs : ils aident à trouver le chemin.',
    ],
  },
  agent: {
    titre: 'Comment livrer ?',
    etapes: [
      {
        titre: 'Prenez une livraison en charge',
        texte:
          'Dans « Disponibles », choisissez une commande proche. Elle passe dans votre tournée.',
      },
      {
        titre: 'Récupérez-la, puis allez chez le client',
        texte: 'Passez au point de dépôt, puis appuyez sur « Itinéraire vers le client ».',
      },
      {
        titre: 'Confirmez la livraison',
        texte: 'Une fois chez le client, appuyez sur « Confirmer la livraison ».',
      },
    ],
    astuces: [
      'Votre position est vérifiée au moment de confirmer : restez près du client.',
      'Le nombre de livraisons en même temps est limité : terminez-en une pour en prendre une autre.',
      'Le gestionnaire peut aussi vous confier une livraison : elle arrive dans « Ma tournée ».',
      'Un client achète sans avoir commandé ? Utilisez « Saisir une vente ».',
    ],
  },
  manager: {
    titre: 'Comment suivre l’activité ?',
    etapes: [
      {
        titre: 'Consultez le tableau de bord',
        texte: 'Il montre les ventes, les livraisons et les boissons préférées des clients.',
      },
      {
        titre: 'Suivez les livraisons',
        texte:
          'Assignez une commande en attente à un agent, filtrez par statut, exportez pour Excel.',
      },
      {
        titre: 'Gérez le catalogue et les dépôts',
        texte: 'Ajoutez, modifiez ou supprimez une boisson ou un point de dépôt.',
      },
      {
        titre: 'Surveillez les stocks',
        texte:
          'Dans « Stocks » : +1, +10 ou une quantité précise. Les ruptures et les stocks bas sont en premier.',
      },
      {
        titre: 'Réglez les règles',
        texte:
          'Dans « Paramètres » : la zone de livraison, la distance de confirmation et l’objectif des agents.',
      },
    ],
    astuces: [
      POINT_DE_DEPOT,
      'Chaque commande retire ses boissons du stock du dépôt ; une annulation les remet.',
      '« Mises à jour en direct » : les nouvelles commandes s’affichent toutes seules.',
    ],
  },
}

/** Bouton « Aide » et mode d'emploi de l'espace. */
export function AideButton({ role }: { role: Role }) {
  const [ouvert, setOuvert] = useState(false)
  const guide = GUIDES[role]

  return (
    <>
      <Button variant="secondary" size="sm" icon={CircleHelp} onClick={() => setOuvert(true)}>
        Aide
      </Button>
      {ouvert ? (
        <Modal title={guide.titre} onClose={() => setOuvert(false)}>
          <ol className="space-y-4">
            {guide.etapes.map(({ titre, texte }, index) => (
              <li key={titre} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{titre}</h3>
                  <p className="text-sm leading-relaxed text-slate-700">{texte}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-6 rounded-xl bg-surface p-4">
            <h3 className="text-sm font-semibold text-slate-900">Bon à savoir</h3>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
              {guide.astuces.map((astuce) => (
                <li key={astuce}>{astuce}</li>
              ))}
            </ul>
          </div>
          <Button size="lg" onClick={() => setOuvert(false)} className="mt-6 w-full">
            J’ai compris
          </Button>
        </Modal>
      ) : null}
    </>
  )
}

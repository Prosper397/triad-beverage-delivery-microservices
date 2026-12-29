import { Ban, Bike, CircleCheck, Clock, type LucideIcon } from 'lucide-react'

import { Badge, type Tone } from '@/components/ui/Badge'

// « annulee » n'est pas produit par l'API aujourd'hui : prévu pour une évolution.
const STATUTS: Record<string, { libelle: string; tone: Tone; icon: LucideIcon }> = {
  en_attente: { libelle: 'En attente', tone: 'warning', icon: Clock },
  en_cours: { libelle: 'En cours', tone: 'info', icon: Bike },
  livree: { libelle: 'Livrée', tone: 'success', icon: CircleCheck },
  annulee: { libelle: 'Annulée', tone: 'danger', icon: Ban },
}

/** Statut d'une livraison : couleur, icône et texte, jamais la couleur seule. */
export function StatusBadge({ statut }: { statut: string }) {
  const config = STATUTS[statut]
  if (!config) return <Badge>{statut}</Badge>
  return (
    <Badge tone={config.tone} icon={config.icon}>
      {config.libelle}
    </Badge>
  )
}

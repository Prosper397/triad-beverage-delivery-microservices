import { Ban, Bike, CircleCheck, Clock, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

const TONES = {
  neutral: 'bg-slate-100 text-slate-700',
  brand: 'bg-brand-50 text-brand-700',
  accent: 'bg-accent-100 text-accent-800',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
} as const

export type Tone = keyof typeof TONES

interface BadgeProps {
  tone?: Tone
  icon?: LucideIcon
  className?: string
  children: ReactNode
}

export function Badge({ tone = 'neutral', icon: Icon, className = '', children }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold transition-colors duration-300 ${TONES[tone]} ${className}`}
    >
      {Icon ? <Icon aria-hidden="true" className="size-4" /> : null}
      {children}
    </span>
  )
}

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

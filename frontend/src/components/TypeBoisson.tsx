import { Beer, Citrus, CupSoda, GlassWater, Milk, Wine, Zap, type LucideIcon } from 'lucide-react'

import { cleType, libelleType } from '../utils/catalogue'
import { Badge } from './ui/Badge'

const ICONES: Record<string, LucideIcon> = {
  soda: CupSoda,
  jus: Citrus,
  eau: GlassWater,
  biere: Beer,
  energisant: Zap,
  laitier: Milk,
}

export function TypeIcon({ type, className = 'size-4' }: { type: string; className?: string }) {
  const Icon = ICONES[cleType(type)] ?? Wine
  return <Icon aria-hidden="true" className={className} />
}

export function TypeBadge({ type }: { type: string }) {
  return (
    <Badge tone="brand">
      <TypeIcon type={type} className="size-3.5" />
      {libelleType(type)}
    </Badge>
  )
}

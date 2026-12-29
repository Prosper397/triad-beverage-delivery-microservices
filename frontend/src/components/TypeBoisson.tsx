import { Beer, Citrus, CupSoda, GlassWater, Milk, Wine, Zap, type LucideIcon } from 'lucide-react'

import { cleType, libelleType } from '../utils/catalogue'

const ICONES: Record<string, LucideIcon> = {
  soda: CupSoda,
  jus: Citrus,
  eau: GlassWater,
  biere: Beer,
  energisant: Zap,
  laitier: Milk,
}

/** Un pastel par type ; l'icône et le texte portent l'information. */
const TEINTES: Record<string, string> = {
  soda: 'bg-peach text-[#8f3a10]',
  jus: 'bg-warning-soft text-warning',
  eau: 'bg-info-soft text-info',
  biere: 'bg-accent-100 text-accent-800',
  energisant: 'bg-lilac text-[#553a94]',
  laitier: 'bg-rose text-[#96284c]',
}

export function TypeIcon({ type, className = 'size-4' }: { type: string; className?: string }) {
  const Icon = ICONES[cleType(type)] ?? Wine
  return <Icon aria-hidden="true" className={className} />
}

export function TypeBadge({ type }: { type: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        TEINTES[cleType(type)] ?? 'bg-brand-50 text-brand-700'
      }`}
    >
      <TypeIcon type={type} className="size-3.5" />
      {libelleType(type)}
    </span>
  )
}

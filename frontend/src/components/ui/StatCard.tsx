import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Skeleton } from './Skeleton'

/** Une teinte par famille : argent, livraisons, agents, clients. */
const TEINTES = {
  neutre: { fond: 'border-line bg-card', icone: 'text-brand-700' },
  argent: { fond: 'border-success/15 bg-success-soft', icone: 'text-success' },
  livraisons: { fond: 'border-info/15 bg-info-soft', icone: 'text-info' },
  agents: { fond: 'border-warning/15 bg-warning-soft', icone: 'text-warning' },
  clients: { fond: 'border-peach-ink/15 bg-peach', icone: 'text-peach-ink' },
} as const

interface StatCardProps {
  label: string
  /** `null` pendant le chargement. */
  value: ReactNode
  hint?: ReactNode
  icon: LucideIcon
  teinte: keyof typeof TEINTES
  highlight?: boolean
}

/** Indicateur chiffré. `highlight` distingue l'indicateur principal d'un écran. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  teinte,
  highlight = false,
}: StatCardProps) {
  const { fond, icone } = TEINTES[teinte]
  return (
    <div
      className={`rounded-2xl border p-4 shadow-card transition duration-200 hover:shadow-raised motion-safe:hover:-translate-y-0.5 sm:p-5 ${fond}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <span
          className={`grid size-9 shrink-0 place-items-center rounded-xl bg-card shadow-card ${icone}`}
        >
          <Icon aria-hidden="true" className="size-5" />
        </span>
      </div>
      <p
        className={`mt-2 break-words chiffre ${
          highlight ? 'text-3xl text-success sm:text-4xl' : 'text-2xl text-slate-900 sm:text-3xl'
        }`}
      >
        {value ?? <Skeleton className="h-8 w-16 sm:h-9" />}
      </p>
      {hint ? <p className="mt-1 text-xs text-slate-700">{hint}</p> : null}
    </div>
  )
}

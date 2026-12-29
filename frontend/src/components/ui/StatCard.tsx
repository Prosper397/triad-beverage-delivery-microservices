import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** Une teinte par famille : argent, livraisons, agents, clients. */
const TEINTES = {
  neutre: { fond: 'border-line bg-card', icone: 'text-brand-600' },
  argent: { fond: 'border-brand-100 bg-success-soft', icone: 'text-brand-600' },
  livraisons: { fond: 'border-[#d8e4f6] bg-info-soft', icone: 'text-info' },
  agents: { fond: 'border-[#f8e4bf] bg-warning-soft', icone: 'text-warning' },
  clients: { fond: 'border-[#f8dcc6] bg-peach', icone: 'text-[#9a3f12]' },
} as const

interface StatCardProps {
  label: string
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
          highlight ? 'text-3xl text-brand-700 sm:text-4xl' : 'text-2xl text-slate-900 sm:text-3xl'
        }`}
      >
        {value}
      </p>
      {hint ? (
        <p className="mt-1 text-xs text-slate-700">{hint}</p>
      ) : null}
    </div>
  )
}

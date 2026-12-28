import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface StatCardProps {
  label: string
  value: string
  hint?: ReactNode
  icon: LucideIcon
  highlight?: boolean
}

/** Indicateur chiffré. `highlight` distingue l'indicateur principal d'un écran. */
export function StatCard({ label, value, hint, icon: Icon, highlight = false }: StatCardProps) {
  return (
    <div
      className={`rounded-2xl border p-4 shadow-card sm:p-5 ${
        highlight ? 'border-brand-700 bg-brand-700 text-white' : 'border-line bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p
          className={`text-sm font-medium ${highlight ? 'text-brand-100' : 'text-slate-600'}`}
        >
          {label}
        </p>
        <Icon
          aria-hidden="true"
          className={`size-5 shrink-0 ${highlight ? 'text-accent-400' : 'text-brand-500'}`}
        />
      </div>
      <p
        className={`mt-2 break-words font-display text-xl font-bold sm:text-2xl ${
          highlight ? '' : 'text-slate-900'
        }`}
      >
        {value}
      </p>
      {hint ? (
        <p className={`mt-1 text-xs ${highlight ? 'text-brand-100' : 'text-slate-600'}`}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

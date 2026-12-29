import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  children?: ReactNode
  action?: ReactNode
}

export function EmptyState({ icon: Icon, title, children, action }: EmptyStateProps) {
  return (
    <div className="flex animate-fade flex-col items-center px-4 py-8 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-surface-sunken text-brand-600">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <p className="mt-3 text-sm font-semibold text-slate-900">{title}</p>
      {children ? (
        <p className="mt-1 max-w-xs text-sm text-slate-600">{children}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  /** Titre affiché, si différent du nom de la page. */
  heading?: string
  subtitle: string
  actions?: ReactNode
}

export function PageHeader({ title, heading = title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <title>{`${title} — Triad`}</title>
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{heading}</h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}

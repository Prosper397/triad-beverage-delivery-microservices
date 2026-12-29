import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  /** Un ou deux mots au-dessus du titre. */
  surtitre: string
  /** Titre affiché, si différent du nom de la page. */
  heading?: string
  subtitle: string
  actions?: ReactNode
}

export function PageHeader({
  title,
  surtitre,
  heading = title,
  subtitle,
  actions,
}: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <title>{`${title} — Triad`}</title>
      <div>
        <p className="surtitre mb-1">{surtitre}</p>
        <h1 className="titre-page">{heading}</h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}

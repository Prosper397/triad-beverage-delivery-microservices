import { Info, type LucideIcon } from 'lucide-react'

interface NonRenseigneProps {
  /** Texte court affiché à la place de la donnée. */
  children: string
  /** Raison de l'absence : infobulle, et texte lu par les lecteurs d'écran. */
  raison: string
  icon?: LucideIcon
}

/** Donnée absente dans un tableau : toujours un texte et une raison, jamais « — ». */
export function NonRenseigne({ children, raison, icon: Icon = Info }: NonRenseigneProps) {
  return (
    <span
      title={raison}
      className="inline-flex cursor-help items-center align-middle gap-1 whitespace-nowrap text-xs text-slate-600"
    >
      <Icon aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
      {children}
      <span className="sr-only"> : {raison}</span>
    </span>
  )
}

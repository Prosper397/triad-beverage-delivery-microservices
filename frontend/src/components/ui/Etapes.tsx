import { Check } from 'lucide-react'

interface EtapesProps {
  label: string
  etapes: ReadonlyArray<{ titre: string; href: `#${string}` }>
  /** Index de l'étape à faire maintenant. */
  courante: number
  /** Consigne de l'étape courante, en une phrase. */
  consigne: string
}

/** Progression d'un parcours. Les étapes guident sans rien bloquer. */
export function Etapes({ label, etapes, courante, consigne }: EtapesProps) {
  return (
    <nav aria-label={label} className="rounded-2xl border border-line bg-card p-4 shadow-card">
      <ol className="grid grid-cols-4 gap-1 sm:gap-2">
        {etapes.map(({ titre, href }, index) => {
          const faite = index < courante
          const active = index === courante
          return (
            <li key={titre} aria-current={active ? 'step' : undefined}>
              <a
                href={href}
                className="flex min-h-11 flex-col items-center gap-2 rounded-xl p-1 text-center sm:flex-row transition sm:text-left sm:hover:bg-surface-sunken"
              >
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors duration-300 ${
                    active
                      ? 'animate-halo bg-accent-500 text-brand-900 ring-4 ring-accent-100'
                      : faite
                        ? 'bg-brand-100 text-brand-700'
                        : 'bg-surface-sunken text-slate-700'
                  }`}
                >
                  {faite ? <Check aria-hidden="true" className="size-4" /> : index + 1}
                </span>
                <span
                  className={`text-xs leading-tight sm:text-sm ${
                    active ? 'font-bold text-slate-900' : 'font-medium text-slate-700'
                  }`}
                >
                  {titre}
                  {faite ? <span className="sr-only"> (terminé)</span> : null}
                </span>
              </a>
            </li>
          )
        })}
      </ol>
      <div aria-hidden="true" className="mt-3 h-1 overflow-hidden rounded-full bg-surface-sunken">
        <div
          className="h-full origin-left rounded-full bg-brand-600 transition-transform duration-500"
          style={{ transform: `scaleX(${(courante + 1) / etapes.length})` }}
        />
      </div>
      <p role="status" className="mt-3 rounded-xl bg-accent-50 px-3 py-2 text-sm text-slate-900">
        <strong>À faire : </strong>
        {consigne}
      </p>
    </nav>
  )
}

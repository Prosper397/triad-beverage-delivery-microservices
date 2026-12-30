import { Minus, Plus } from 'lucide-react'

interface StepperProps {
  /** Nom du produit, repris dans le nom accessible des boutons. */
  nom: string
  quantite: number
  onChange: (delta: number) => void
  /** Quantité maximale ; null si elle est inconnue ou sans limite. */
  max?: number | null
}

export function Stepper({ nom, quantite, onChange, max = null }: StepperProps) {
  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        aria-label={`Retirer ${nom}`}
        onClick={() => onChange(-1)}
        disabled={quantite === 0}
        className="grid size-11 place-items-center sm:size-9 rounded-xl border border-line text-slate-700 transition hover:border-brand-300 hover:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Minus aria-hidden="true" className="size-4" />
      </button>
      <span aria-live="polite" className="min-w-7 text-center text-sm font-bold tabular-nums">
        <span
          key={quantite}
          className={`inline-block ${quantite > 0 ? 'animate-pop text-brand-700' : 'text-slate-600'}`}
        >
          {quantite}
        </span>
      </span>
      <button
        type="button"
        aria-label={`Ajouter ${nom}`}
        onClick={() => onChange(1)}
        disabled={max !== null && quantite >= max}
        className="disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-brand-200 disabled:hover:bg-brand-50 disabled:hover:text-brand-700 grid size-11 place-items-center sm:size-9 rounded-xl border border-brand-200 bg-brand-50 text-brand-700 transition hover:border-brand-500 hover:bg-brand-600 hover:text-on-brand"
      >
        <Plus aria-hidden="true" className="size-4" />
      </button>
    </div>
  )
}

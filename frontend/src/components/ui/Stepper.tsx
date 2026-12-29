import { Minus, Plus } from 'lucide-react'

interface StepperProps {
  /** Nom du produit, repris dans le nom accessible des boutons. */
  nom: string
  quantite: number
  onChange: (delta: number) => void
}

export function Stepper({ nom, quantite, onChange }: StepperProps) {
  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        aria-label={`Retirer ${nom}`}
        onClick={() => onChange(-1)}
        disabled={quantite === 0}
        className="grid size-11 place-items-center sm:size-9 rounded-xl border border-line text-slate-700 transition hover:border-brand-300 hover:bg-surface-sunken active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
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
        className="grid size-11 place-items-center sm:size-9 rounded-xl border border-brand-200 bg-brand-50 text-brand-700 transition hover:border-brand-500 hover:bg-brand-600 hover:text-on-brand active:scale-95"
      >
        <Plus aria-hidden="true" className="size-4" />
      </button>
    </div>
  )
}

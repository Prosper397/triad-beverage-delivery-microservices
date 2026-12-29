import { Palette } from 'lucide-react'
import { useId } from 'react'

import { choisirTheme, THEMES, useTheme } from '../../utils/theme'

/** Choix de l'ambiance. Boutons radio natifs : flèches du clavier et focus inclus. */
export function ThemeSelector({ className = '' }: { className?: string }) {
  const actuel = useTheme()
  const groupe = useId()

  return (
    <fieldset role="radiogroup" className={className}>
      <legend className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700">
        <Palette aria-hidden="true" className="size-4 text-brand-700" />
        Thème
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {THEMES.map(({ id, nom, fond, accent, second }) => (
          <label
            key={id}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line px-2 text-xs font-medium text-slate-700 transition hover:border-brand-300 hover:bg-surface-sunken has-checked:border-brand-500 has-checked:bg-brand-50 has-checked:font-semibold has-checked:text-brand-700 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-500"
          >
            <input
              type="radio"
              name={groupe}
              value={id}
              checked={id === actuel}
              onChange={() => choisirTheme(id)}
              className="sr-only"
            />
            {/* Aperçu : fond de l'ambiance, accent principal et accent secondaire. */}
            <span
              aria-hidden="true"
              className="flex h-6 w-7 shrink-0 items-center justify-center gap-0.5 rounded-full border border-line-strong"
              style={{ backgroundColor: fond }}
            >
              <span className="size-3 rounded-full" style={{ backgroundColor: accent }} />
              <span className="size-2 rounded-full" style={{ backgroundColor: second }} />
            </span>
            {nom}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

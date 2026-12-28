import { libelleType, typesDuCatalogue } from '../utils/catalogue'

interface FiltreCatalogueProps {
  produits: Array<{ nom: string; type: string }>
  recherche: string
  onRecherche: (valeur: string) => void
  type: string | null
  onType: (type: string | null) => void
}

/** Recherche par nom et filtre par type, communs aux espaces client et agent. */
export function FiltreCatalogue({
  produits,
  recherche,
  onRecherche,
  type,
  onType,
}: FiltreCatalogueProps) {
  const types = typesDuCatalogue(produits)

  return (
    <div className="mt-3 space-y-2">
      <label className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3">
        <span aria-hidden="true" className="text-slate-400">
          ⌕
        </span>
        <input
          type="search"
          value={recherche}
          onChange={(event) => onRecherche(event.target.value)}
          placeholder="Rechercher une boisson"
          aria-label="Rechercher une boisson"
          className="w-full bg-transparent p-3 text-sm outline-none placeholder:text-slate-400"
        />
      </label>
      {types.length > 1 ? (
        <div role="group" aria-label="Filtrer par type" className="flex flex-wrap gap-1.5">
          {[null, ...types].map((valeur) => {
            const actif = valeur === type
            return (
              <button
                key={valeur ?? 'tous'}
                type="button"
                aria-pressed={actif}
                onClick={() => onType(valeur)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                  actif
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {valeur === null ? 'Tous' : libelleType(valeur)}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

import { SearchInput } from '@/components/ui/Field'
import { libelleType, typesDuCatalogue } from '@/utils/catalogue'

import { TypeIcon } from './TypeBoisson'

interface FiltreCatalogueProps {
  produits: Array<{ nom: string; type: string }>
  recherche: string
  onRecherche: (valeur: string) => void
  type: string | null
  onType: (type: string | null) => void
  /** Nombre de produits affichés après filtrage. */
  resultats: number
}

/** Recherche par nom et filtre par type, communs aux espaces client et agent. */
export function FiltreCatalogue({
  produits,
  recherche,
  onRecherche,
  type,
  onType,
  resultats,
}: FiltreCatalogueProps) {
  const types = typesDuCatalogue(produits)

  return (
    <div className="space-y-3">
      <SearchInput value={recherche} onChange={onRecherche} label="Rechercher une boisson" />
      <div className="flex flex-wrap items-center gap-2">
        {types.length > 1 ? (
          <div role="group" aria-label="Filtrer par type" className="flex flex-wrap gap-2">
            {[null, ...types].map((valeur) => {
              const actif = valeur === type
              return (
                <button
                  key={valeur ?? 'tous'}
                  type="button"
                  aria-pressed={actif}
                  onClick={() => onType(valeur)}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition sm:min-h-9 ${
                    actif
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-line bg-card text-slate-700 hover:border-brand-300 hover:bg-surface-sunken'
                  }`}
                >
                  {valeur === null ? null : <TypeIcon type={valeur} />}
                  {valeur === null ? 'Tous' : libelleType(valeur)}
                </button>
              )
            })}
          </div>
        ) : null}
        <p role="status" className="ml-auto text-sm text-slate-600">
          {resultats} boisson{resultats > 1 ? 's' : ''}
        </p>
      </div>
    </div>
  )
}

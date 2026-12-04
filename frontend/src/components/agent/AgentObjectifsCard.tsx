import type { ObjectifsAgent } from '../../api/agent'
import { RetryError } from '../RetryError'
import { formatFcfa, formatLongDate } from '../../utils/format'

interface AgentObjectifsCardProps {
  objectifs: ObjectifsAgent | null
  loading: boolean
  error: string | null
  onRetry: () => void
}

export function AgentObjectifsCard({
  objectifs,
  loading,
  error,
  onRetry,
}: AgentObjectifsCardProps) {
  return (
    <section className="rounded-2xl bg-brand-600 p-4 text-white shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-brand-100">
            Objectifs du jour
          </p>
          <h2 className="mt-1 text-sm font-semibold">
            {objectifs
              ? formatLongDate(new Date(`${objectifs.date}T12:00:00`))
              : 'Aujourd’hui'}
          </h2>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-white/30 px-2.5 py-1.5 text-[11px] font-medium transition hover:bg-white/10"
        >
          Actualiser
        </button>
      </div>

      {error && !objectifs ? (
        <div className="mt-3 rounded-xl bg-white p-3 text-slate-900">
          <RetryError message={error} onRetry={onRetry} />
        </div>
      ) : !objectifs ? (
        <p className="mt-3 text-xs text-brand-100">Chargement des objectifs…</p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-[10px] text-brand-100">Ventes du jour</p>
              <p className="mt-1 text-xl font-bold">{objectifs.ventes_jour}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-[10px] text-brand-100">Chiffre d’affaires</p>
              <p className="mt-1 truncate text-lg font-bold">
                {formatFcfa(objectifs.chiffre_affaires_jour)}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-[10px] text-brand-100">Livraisons faites</p>
              <p className="mt-1 text-xl font-bold">
                {objectifs.livraisons_faites_jour}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-[10px] text-brand-100">En cours</p>
              <p className="mt-1 text-xl font-bold">
                {objectifs.livraisons_en_cours}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-[11px]">
              <span>
                {objectifs.livraisons_faites_jour} / {objectifs.objectif_livraisons}{' '}
                livraisons
              </span>
              <span className="font-semibold">
                {objectifs.pourcentage_objectif} %
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={objectifs.pourcentage_objectif}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-2 h-2 overflow-hidden rounded-full bg-white/20"
            >
              <div
                className="h-full rounded-full bg-accent-400"
                style={{ width: `${objectifs.pourcentage_objectif}%` }}
              />
            </div>
          </div>
        </>
      )}
      {loading && objectifs ? (
        <p className="mt-2 text-[10px] text-brand-100">Mise à jour…</p>
      ) : null}
    </section>
  )
}

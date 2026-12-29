import { Banknote, Bike, PackageCheck, RotateCw, ShoppingBag } from 'lucide-react'

import type { ObjectifsAgent } from '../../api/agent'
import { formatFcfa, formatLongDate } from '../../utils/format'
import { RetryError } from '../RetryError'
import { Button } from '../ui/Button'
import { Skeleton } from '../ui/Skeleton'
import { StatCard } from '../ui/StatCard'

interface AgentObjectifsCardProps {
  nom: string | null
  objectifs: ObjectifsAgent | null
  /** Livraisons dans la tournée et livraisons à prendre ; null au chargement. */
  aLivrer: number | null
  disponibles: number | null
  loading: boolean
  error: string | null
  onRetry: () => void
}

function tacheDuJour(aLivrer: number | null, disponibles: number | null): string {
  if (aLivrer === null || disponibles === null) return 'Chargement de votre journée…'
  if (aLivrer > 0) {
    return `Vous avez ${aLivrer} livraison${aLivrer > 1 ? 's' : ''} à faire. Ouvrez « Ma tournée » pour continuer.`
  }
  if (disponibles > 0) {
    return `${disponibles} livraison${disponibles > 1 ? 's vous attendent' : ' vous attend'}. Prenez-en une en charge.`
  }
  return 'Aucune livraison pour le moment. Les nouvelles commandes s’afficheront ici.'
}

/** Titre de l'espace agent, objectif du jour et indicateurs. */
export function AgentObjectifsCard({
  nom,
  objectifs,
  aLivrer,
  disponibles,
  loading,
  error,
  onRetry,
}: AgentObjectifsCardProps) {
  const progression = objectifs
    ? Math.min(100, Math.max(0, objectifs.pourcentage_objectif))
    : 0

  return (
    <section id="objectifs" aria-labelledby="titre-objectifs">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-600 first-letter:uppercase">
            {objectifs
              ? formatLongDate(new Date(`${objectifs.date}T12:00:00`))
              : 'Aujourd’hui'}
          </p>
          <h1 id="titre-objectifs" className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Bonjour{nom ? `, ${nom}` : ''}
          </h1>
          <p role="status" className="mt-1 text-base text-slate-700">
            {tacheDuJour(aLivrer, disponibles)}
          </p>
        </div>
        <Button
          variant="secondary"
          icon={RotateCw}
          loading={loading && objectifs !== null}
          onClick={onRetry}
        >
          Actualiser
        </Button>
      </div>

      <div className="mt-5">
        {error && !objectifs ? (
          <RetryError message={error} onRetry={onRetry} />
        ) : !objectifs ? (
          <div role="status" aria-label="Chargement des objectifs" className="space-y-4">
            <Skeleton className="h-24 rounded-2xl" />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[0, 1, 2, 3].map((index) => (
                <Skeleton key={index} className="h-28 rounded-2xl" />
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            <div className="rounded-2xl bg-linear-to-br from-brand-600 to-brand-700 p-5 text-white shadow-card">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-brand-100">
                    Objectif de livraisons du jour
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold">
                    {objectifs.livraisons_faites_jour} sur {objectifs.objectif_livraisons}
                  </p>
                </div>
                <p className="font-display text-2xl font-bold text-accent-400">
                  {objectifs.pourcentage_objectif} %
                </p>
              </div>
              <div
                role="progressbar"
                aria-label="Objectif de livraisons du jour"
                aria-valuenow={progression}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/20"
              >
                <div
                  className="h-full origin-left animate-grow rounded-full bg-accent-500 transition-[width] duration-500"
                  style={{ width: `${progression}%` }}
                />
              </div>
              {objectifs.livraisons_faites_jour >= objectifs.objectif_livraisons ? (
                <p className="mt-3 text-sm font-medium text-brand-50">
                  Objectif atteint, bravo !
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <StatCard
                teinte="argent"
                label="Chiffre d’affaires du jour"
                value={formatFcfa(objectifs.chiffre_affaires_jour)}
                icon={Banknote}
              />
              <StatCard
                teinte="clients"
                label="Ventes du jour"
                value={String(objectifs.ventes_jour)}
                icon={ShoppingBag}
              />
              <StatCard
                teinte="livraisons"
                label="Livraisons faites"
                value={String(objectifs.livraisons_faites_jour)}
                icon={PackageCheck}
              />
              <StatCard
                teinte="livraisons"
                label="En cours"
                value={String(objectifs.livraisons_en_cours)}
                icon={Bike}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

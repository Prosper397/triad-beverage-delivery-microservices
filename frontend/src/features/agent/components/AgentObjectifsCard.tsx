import { Banknote, Bike, PackageCheck, RotateCw, ShoppingBag } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { Montant } from '@/components/ui/Montant'
import { RetryError } from '@/components/ui/RetryError'
import { Skeleton, SkeletonGroup, SkeletonStat } from '@/components/ui/Skeleton'
import { StatCard } from '@/components/ui/StatCard'
import type { ObjectifsAgent } from '@/types'
import { formatLongDate } from '@/utils/format'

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
  const progression = objectifs ? Math.min(100, Math.max(0, objectifs.pourcentage_objectif)) : 0

  return (
    <section id="objectifs" aria-labelledby="titre-objectifs">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="surtitre mb-1">
            {objectifs ? formatLongDate(new Date(`${objectifs.date}T12:00:00`)) : 'Aujourd’hui'}
          </p>
          <h1 id="titre-objectifs" className="titre-page">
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
          <SkeletonGroup label="Chargement des objectifs" className="space-y-3 sm:space-y-4">
            <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
              <Skeleton className="h-4 w-48" />
              <div className="mt-2 flex justify-between">
                <Skeleton className="h-9 w-24" />
                <Skeleton className="h-9 w-16" />
              </div>
              <Skeleton className="mt-4 h-2" />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {[0, 1, 2, 3].map((index) => (
                <SkeletonStat key={index} />
              ))}
            </div>
          </SkeletonGroup>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-700">
                    Objectif de livraisons du jour
                  </p>
                  <p className="mt-1 chiffre text-3xl text-slate-900">
                    {objectifs.livraisons_faites_jour} sur {objectifs.objectif_livraisons}
                  </p>
                </div>
                <p className="chiffre text-3xl text-accent-800">
                  {objectifs.pourcentage_objectif} %
                </p>
              </div>
              <div
                role="progressbar"
                aria-label="Objectif de livraisons du jour"
                aria-valuenow={progression}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-4 h-2 overflow-hidden rounded-full bg-surface-sunken"
              >
                <div
                  className="h-full origin-left animate-grow rounded-full bg-brand-500 transition-[width] duration-500"
                  style={{ width: `${progression}%` }}
                />
              </div>
              {objectifs.livraisons_faites_jour >= objectifs.objectif_livraisons ? (
                <p className="mt-3 text-sm font-medium text-success">Objectif atteint, bravo !</p>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <StatCard
                teinte="argent"
                label="Chiffre d’affaires du jour"
                value={<Montant valeur={objectifs.chiffre_affaires_jour} />}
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

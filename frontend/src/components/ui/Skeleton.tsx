import type { ReactNode } from 'react'

/** Bloc d'attente. Le reflet glisse au même rythme sur tout l'écran. */
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative block overflow-hidden rounded-xl bg-surface-sunken after:absolute after:inset-0 after:animate-shimmer after:bg-linear-to-r after:from-transparent after:via-card after:to-transparent ${className}`}
    />
  )
}

/** Regroupe des blocs d'attente en une seule annonce pour les lecteurs d'écran. */
export function SkeletonGroup({
  label = 'Chargement',
  className,
  children,
}: {
  label?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div role="status" aria-label={label} className={className}>
      {children}
    </div>
  )
}

const repeter = (nombre: number, rendre: (index: number) => ReactNode) =>
  Array.from({ length: nombre }, (_, index) => rendre(index))

/** Lignes « titre et détail à gauche, montant à droite ». */
export function SkeletonList({ rows = 3 }: { rows?: number }) {
  return (
    <SkeletonGroup className="divide-y divide-line">
      {repeter(rows, (index) => (
        <div key={index} className="flex items-center justify-between gap-4 py-3">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-3/5" />
          </div>
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </SkeletonGroup>
  )
}

/** Tableau : en-tête et lignes aux dimensions de DataTable. */
export function SkeletonTable({ rows = 6 }: { rows?: number }) {
  return (
    <SkeletonGroup className="overflow-hidden rounded-xl border border-line">
      <div className="flex h-11 items-center gap-6 border-b border-line bg-surface px-3 sm:h-12">
        {repeter(5, (index) => (
          <Skeleton key={index} className="h-3 w-16 shrink-0" />
        ))}
      </div>
      {repeter(rows, (ligne) => (
        <div
          key={ligne}
          className="flex h-13 items-center gap-6 border-b border-line px-3 last:border-b-0"
        >
          <Skeleton className="h-4 w-10 shrink-0" />
          <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-20 shrink-0" />
        </div>
      ))}
    </SkeletonGroup>
  )
}

/** Indicateur chiffré : même cadre et mêmes lignes que StatCard. */
export function SkeletonStat({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-2xl border border-line bg-card p-4 shadow-card sm:p-5 ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="size-9" />
      </div>
      <Skeleton className="mt-2 h-8 w-20 sm:h-9" />
      <Skeleton className="mt-2 h-3 w-28" />
    </div>
  )
}

const HAUTEURS = ['h-2/5', 'h-3/5', 'h-1/3', 'h-4/5', 'h-1/2', 'h-11/12', 'h-3/5']
const LARGEURS = ['w-full', 'w-4/5', 'w-3/4', 'w-3/5', 'w-1/2', 'w-2/5', 'w-1/3']

/** Histogramme : sept barres verticales, ou sept barres horizontales avec leur nom. */
export function SkeletonChart({ horizontal = false }: { horizontal?: boolean }) {
  return horizontal ? (
    <SkeletonGroup label="Chargement du graphique" className="space-y-5 py-2">
      {LARGEURS.map((largeur) => (
        <div key={largeur} className="flex items-center gap-3">
          <Skeleton className="h-4 w-28 shrink-0" />
          <div className="flex-1">
            <Skeleton className={`h-4.5 rounded-md ${largeur}`} />
          </div>
        </div>
      ))}
    </SkeletonGroup>
  ) : (
    <SkeletonGroup
      label="Chargement du graphique"
      className="flex h-72 items-end justify-around gap-3 border-b border-line pl-12"
    >
      {HAUTEURS.map((hauteur, index) => (
        <Skeleton key={index} className={`w-10 rounded-b-none rounded-t-md ${hauteur}`} />
      ))}
    </SkeletonGroup>
  )
}

/** Page entière, le temps de télécharger son code. */
export function PageSkeleton({ entete = false }: { entete?: boolean }) {
  return (
    <SkeletonGroup label="Chargement de la page">
      {entete ? (
        <div className="flex h-16 items-center border-b border-line bg-card px-4 sm:px-6">
          <Skeleton className="h-8 w-28" />
        </div>
      ) : null}
      <div className={entete ? 'mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8' : ''}>
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-3 h-9 w-64 max-w-full" />
        <Skeleton className="mt-3 h-4 w-80 max-w-full" />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {repeter(4, (index) => (
            <SkeletonStat key={index} />
          ))}
        </div>
      </div>
    </SkeletonGroup>
  )
}

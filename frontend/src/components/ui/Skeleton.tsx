export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-shimmer rounded-xl bg-linear-to-r from-surface-sunken via-card to-surface-sunken bg-[length:200%_100%] ${className}`}
    />
  )
}

interface SkeletonListProps {
  rows?: number
  className?: string
}

/** Lignes d'attente d'une liste, annoncées une seule fois aux lecteurs d'écran. */
export function SkeletonList({ rows = 3, className = 'h-14' }: SkeletonListProps) {
  return (
    <div role="status" aria-label="Chargement" className="space-y-3">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className={`w-full ${className}`} />
      ))}
    </div>
  )
}

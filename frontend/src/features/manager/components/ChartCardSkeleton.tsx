import { Card } from '@/components/ui/Card'
import { Skeleton, SkeletonChart } from '@/components/ui/Skeleton'

/** Carte de graphique, le temps de télécharger la bibliothèque. */
export function ChartCardSkeleton({ horizontal = false }: { horizontal?: boolean }) {
  return (
    <Card className="h-full">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-48 max-w-full" />
          <Skeleton className="h-3 w-36" />
        </div>
      </div>
      <div className="mt-6">
        <SkeletonChart horizontal={horizontal} />
      </div>
    </Card>
  )
}

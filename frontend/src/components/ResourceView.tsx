import type { ReactNode } from 'react'

import type { ApiResource } from '../hooks/useApiResource'
import { RetryError } from './RetryError'
import { SkeletonList } from './ui/Skeleton'

interface ResourceViewProps<T> {
  resource: ApiResource<T>
  /** Attente propre à la section ; une liste de lignes par défaut. */
  skeleton?: ReactNode
  children: (data: T) => ReactNode
}

/** Affiche une ressource d'API : erreur avec nouvelle tentative, attente ou contenu. */
export function ResourceView<T>({ resource, skeleton, children }: ResourceViewProps<T>) {
  if (resource.data !== null) return children(resource.data)
  if (resource.error) {
    return (
      <RetryError
        message={resource.error}
        onRetry={() => {
          void resource.reload()
        }}
      />
    )
  }
  return skeleton ?? <SkeletonList rows={5} className="h-11" />
}

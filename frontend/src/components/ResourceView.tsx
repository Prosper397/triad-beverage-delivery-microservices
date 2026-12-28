import { useEffect, useState, type ReactNode } from 'react'

import type { ApiResource } from '../hooks/useApiResource'
import { RetryError } from './RetryError'
import { SkeletonList } from './ui/Skeleton'

const ATTENTE_LONGUE_MS = 5_000

/** Rassure l'utilisateur quand le chargement dure plus que d'habitude. */
function AttenteLongue() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), ATTENTE_LONGUE_MS)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <p role="status" className="mt-3 text-center text-sm text-slate-600 empty:hidden">
      {visible ? 'Le chargement est plus long que d’habitude. Merci de patienter…' : null}
    </p>
  )
}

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
  return (
    <>
      {skeleton ?? <SkeletonList rows={5} className="h-11" />}
      <AttenteLongue />
    </>
  )
}

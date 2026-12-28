import { useCallback, useEffect, useRef, useState } from 'react'

import { getErrorMessage } from '../api/errors'

interface ResourceState<T> {
  data: T | null
  error: string | null
  loading: boolean
}

export interface ApiResource<T> extends ResourceState<T> {
  reload: () => Promise<void>
}

/**
 * Charge une ressource API et expose un `reload` stable.
 * Le loader doit être stable (constante au niveau module) pour éviter les boucles.
 */
export function useApiResource<T>(load: () => Promise<T>): ApiResource<T> {
  const [state, setState] = useState<ResourceState<T>>({
    data: null,
    error: null,
    loading: true,
  })
  const latestRequest = useRef(0)

  const reload = useCallback(async () => {
    const requestId = ++latestRequest.current
    setState((current) => ({ ...current, error: null, loading: true }))

    try {
      const data = await load()
      if (requestId === latestRequest.current) {
        setState({ data, error: null, loading: false })
      }
    } catch (caught) {
      if (requestId === latestRequest.current) {
        setState((current) => ({
          ...current,
          error: getErrorMessage(caught, 'Impossible de charger les données.'),
          loading: false,
        }))
      }
    }
  }, [load])

  useEffect(() => {
    void reload()
  }, [reload])

  return { ...state, reload }
}

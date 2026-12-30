import { useCallback, useEffect, useRef, useState } from 'react'

import { getErrorMessage } from '@/api'

interface ResourceState<T> {
  data: T | null
  error: string | null
  loading: boolean
}

export interface ApiResource<T> extends ResourceState<T> {
  reload: () => Promise<void>
  /** Change la donnée affichée sans attendre le serveur (mise à jour optimiste). */
  modifier: (transformer: (data: T) => T) => void
}

/**
 * Charge une ressource API et expose un `reload` stable.
 * Le loader doit être stable (constante au niveau module) pour éviter les boucles.
 * Avec `actif` à false, rien n'est chargé tant que la donnée n'est pas utile.
 * Au retour de la connexion internet, la donnée est rechargée.
 */
export function useApiResource<T>(
  load: (options: { signal: AbortSignal }) => Promise<T>,
  actif = true,
): ApiResource<T> {
  const [state, setState] = useState<ResourceState<T>>({
    data: null,
    error: null,
    loading: true,
  })
  const enCours = useRef<AbortController | null>(null)

  const charger = useCallback(async () => {
    enCours.current?.abort()
    const controleur = new AbortController()
    enCours.current = controleur
    const { signal } = controleur

    try {
      const data = await load({ signal })
      if (!signal.aborted) setState({ data, error: null, loading: false })
    } catch (caught) {
      if (signal.aborted) return
      setState((current) => ({
        ...current,
        error: getErrorMessage(caught, 'Impossible de charger les données.'),
        loading: false,
      }))
    }
  }, [load])

  const reload = useCallback(() => {
    setState((current) => ({ ...current, error: null, loading: true }))
    return charger()
  }, [charger])

  const modifier = useCallback((transformer: (data: T) => T) => {
    // Une réponse partie avant la modification l'effacerait.
    enCours.current?.abort()
    setState(({ data, error }) => ({
      data: data === null ? null : transformer(data),
      error,
      loading: false,
    }))
  }, [])

  useEffect(() => {
    if (!actif) return
    // oxlint-disable-next-line react/set-state-in-effect -- l'état ne change qu'après la réponse
    void charger()
    const auRetour = () => void reload()
    window.addEventListener('online', auRetour)
    return () => {
      window.removeEventListener('online', auRetour)
      enCours.current?.abort()
    }
  }, [actif, charger, reload])

  return { ...state, reload, modifier }
}

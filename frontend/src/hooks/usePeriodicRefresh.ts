import { useEffect, useRef } from 'react'

/**
 * Rafraîchissement périodique, suspendu quand l'onglet est caché.
 * Un retour au premier plan déclenche un rattrapage immédiat avant de
 * reprendre l'intervalle.
 */
export function usePeriodicRefresh(onTick: () => void, intervalMs: number): void {
  const onTickRef = useRef(onTick)

  useEffect(() => {
    onTickRef.current = onTick
  }, [onTick])

  useEffect(() => {
    let timer: number | undefined
    // Hors ligne, un essai voué à l'échec n'apporterait rien.
    const rafraichir = () => {
      if (navigator.onLine) onTickRef.current()
    }

    const stop = () => {
      if (timer !== undefined) {
        window.clearInterval(timer)
        timer = undefined
      }
    }

    const start = () => {
      stop()
      timer = window.setInterval(rafraichir, intervalMs)
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        rafraichir()
        start()
      } else {
        stop()
      }
    }

    if (document.visibilityState === 'visible') {
      start()
    }
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      stop()
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [intervalMs])
}

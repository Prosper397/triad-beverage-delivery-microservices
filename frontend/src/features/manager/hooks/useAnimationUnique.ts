import { useCallback, useState } from 'react'

const DUREE_MS = 600

/**
 * Réglages Recharts : les barres montent à la première apparition seulement.
 * Les rafraîchissements en direct ne rejouent jamais l'animation.
 */
export function useAnimationUnique() {
  const [active, setActive] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const terminer = useCallback(() => setActive(false), [])

  return {
    isAnimationActive: active,
    animationDuration: DUREE_MS,
    animationEasing: 'ease-out',
    onAnimationEnd: terminer,
  } as const
}

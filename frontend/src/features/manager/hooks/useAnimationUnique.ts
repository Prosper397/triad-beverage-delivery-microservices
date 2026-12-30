import { useCallback, useState } from 'react'

const DUREE_MS = 600

/**
 * Réglages Recharts : les barres montent à la première apparition seulement.
 * Sur téléphone, elles s'affichent d'emblée : animer un graphique y bloque l'écran.
 * Les rafraîchissements en direct ne rejouent jamais l'animation.
 */
export function useAnimationUnique() {
  const [active, setActive] = useState(
    () =>
      window.matchMedia('(min-width: 40rem) and (prefers-reduced-motion: no-preference)').matches,
  )
  const terminer = useCallback(() => setActive(false), [])

  return {
    isAnimationActive: active,
    animationDuration: DUREE_MS,
    animationEasing: 'ease-out',
    onAnimationEnd: terminer,
  } as const
}

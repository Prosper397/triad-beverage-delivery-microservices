import { useEffect, useRef, useState } from 'react'

/** Devient vrai, une fois pour toutes, quand l'élément approche de l'écran. */
export function useProcheEcran<E extends HTMLElement>(marge = '300px') {
  const element = useRef<E>(null)
  const [proche, setProche] = useState(false)

  useEffect(() => {
    const noeud = element.current
    if (!noeud || proche) return
    const observateur = new IntersectionObserver(
      ([entree]) => {
        if (entree?.isIntersecting) setProche(true)
      },
      { rootMargin: marge },
    )
    observateur.observe(noeud)
    return () => observateur.disconnect()
  }, [marge, proche])

  return { element, proche }
}

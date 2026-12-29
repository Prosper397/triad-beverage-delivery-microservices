import { useEffectEvent, useLayoutEffect, useRef } from 'react'

const FOCALISABLES =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]'

/**
 * Comportement commun aux fenêtres fondées sur <dialog> : le focus tourne à
 * l'intérieur (Tab et Maj+Tab), Échap et un clic à l'extérieur ferment, et le
 * focus revient au bouton d'origine. À monter seulement quand elle est ouverte.
 */
export function useDialogModal(onClose: () => void) {
  const dialog = useRef<HTMLDialogElement>(null)
  const fermer = useEffectEvent(onClose)

  // useLayoutEffect : close() doit précéder le retrait du DOM pour rendre le focus.
  useLayoutEffect(() => {
    const noeud = dialog.current
    if (!noeud) return
    const declencheur = document.activeElement
    const ecoute = new AbortController()
    const { signal } = ecoute

    noeud.addEventListener(
      'cancel',
      (event) => {
        event.preventDefault()
        fermer()
      },
      { signal },
    )
    noeud.addEventListener(
      'mousedown',
      (event) => {
        if (event.target === noeud) fermer()
      },
      { signal },
    )
    noeud.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Tab') return
        const elements = [...noeud.querySelectorAll<HTMLElement>(FOCALISABLES)].filter((element) =>
          element.checkVisibility(),
        )
        const bord = event.shiftKey ? elements.at(0) : elements.at(-1)
        const oppose = event.shiftKey ? elements.at(-1) : elements.at(0)
        if (document.activeElement !== bord && document.activeElement !== noeud) return
        event.preventDefault()
        oppose?.focus()
      },
      { signal },
    )
    noeud.showModal()

    return () => {
      ecoute.abort()
      noeud.close()
      // Le bouton d'origine a pu disparaître, par exemple avec la ligne supprimée.
      if (declencheur instanceof HTMLElement && declencheur.isConnected) declencheur.focus()
      else document.getElementById('contenu')?.focus()
    }
  }, [])

  return dialog
}

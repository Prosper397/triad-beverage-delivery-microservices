import { useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'

interface TabsProps<T extends string> {
  label: string
  tabs: ReadonlyArray<{ value: T; label: string; count?: number }>
  value: T
  onChange: (value: T) => void
  /** Contenu de l'onglet actif. */
  children: ReactNode
}

/** Onglets accessibles : flèches gauche et droite, Début et Fin. */
export function Tabs<T extends string>({ label, tabs, value, onChange, children }: TabsProps<T>) {
  const id = useId()
  const liste = useRef<HTMLDivElement>(null)
  const indicateur = useRef<HTMLSpanElement>(null)

  // Le fond de l'onglet actif glisse de l'un à l'autre, et suit les redimensionnements.
  useLayoutEffect(() => {
    const conteneur = liste.current
    if (!conteneur) return
    const placer = () => {
      const actif = conteneur.querySelector<HTMLElement>('[aria-selected=true]')
      if (!actif || !indicateur.current) return
      indicateur.current.style.width = `${actif.offsetWidth}px`
      indicateur.current.style.transform = `translateX(${actif.offsetLeft}px)`
    }
    placer()
    const observateur = new ResizeObserver(placer)
    for (const onglet of conteneur.querySelectorAll('[role=tab]')) observateur.observe(onglet)
    return () => observateur.disconnect()
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- l'onglet actif est lu dans le DOM
  }, [value])

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex((tab) => tab.value === value)
    const cible = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key]
    const onglet = cible === undefined ? undefined : tabs[cible]
    if (cible === undefined || !onglet) return
    event.preventDefault()
    onChange(onglet.value)
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]')[cible]?.focus()
  }

  return (
    <>
      {/* Le focus va à l'onglet actif, jamais à la barre elle-même. */}
      {/* oxlint-disable-next-line jsx-a11y/interactive-supports-focus */}
      <div
        ref={liste}
        role="tablist"
        aria-label={label}
        onKeyDown={handleKeyDown}
        className="relative flex gap-1 overflow-x-auto rounded-xl bg-surface-sunken p-1"
      >
        <span
          ref={indicateur}
          aria-hidden="true"
          className="absolute inset-y-1 left-0 rounded-lg bg-card shadow-card transition-[transform,width] duration-200"
        />
        {tabs.map((tab) => {
          const actif = tab.value === value
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              id={`${id}-${tab.value}`}
              aria-selected={actif}
              aria-controls={`${id}-panneau`}
              tabIndex={actif ? 0 : -1}
              onClick={() => onChange(tab.value)}
              className={`relative flex min-h-11 sm:min-h-10 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1 text-xs font-semibold sm:gap-2 sm:px-3 sm:text-sm transition ${
                actif ? 'text-brand-700' : 'text-slate-700 hover:text-brand-700'
              }`}
            >
              {tab.label}
              {tab.count !== undefined ? (
                <span
                  className={`min-w-5 rounded-full px-1 py-0 text-center text-xs transition-colors ${
                    actif ? 'bg-brand-100 text-brand-700' : 'bg-card text-slate-700'
                  }`}
                >
                  {tab.count}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
      <div
        key={value}
        role="tabpanel"
        id={`${id}-panneau`}
        aria-labelledby={`${id}-${value}`}
        className="mt-4 animate-fade"
      >
        {children}
      </div>
    </>
  )
}

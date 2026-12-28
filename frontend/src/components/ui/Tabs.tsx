import { useId, type KeyboardEvent, type ReactNode } from 'react'

interface TabsProps<T extends string> {
  label: string
  tabs: ReadonlyArray<{ value: T; label: string; count?: number }>
  value: T
  onChange: (value: T) => void
  /** Contenu de l'onglet actif. */
  children: ReactNode
}

/** Onglets accessibles : flèches gauche et droite, Début et Fin. */
export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
  children,
}: TabsProps<T>) {
  const id = useId()

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex((tab) => tab.value === value)
    const cible = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key]
    if (cible === undefined) return
    event.preventDefault()
    onChange(tabs[cible].value)
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]')[cible]?.focus()
  }

  return (
    <>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={handleKeyDown}
        className="flex gap-1 overflow-x-auto rounded-xl bg-surface-sunken p-1"
      >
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
              className={`flex min-h-11 sm:min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-semibold sm:px-3 sm:text-sm transition ${
                actif
                  ? 'bg-white text-brand-700 shadow-card'
                  : 'text-slate-700 hover:text-brand-700'
              }`}
            >
              {tab.label}
              {tab.count !== undefined ? (
                <span
                  className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-xs ${
                    actif ? 'bg-brand-600 text-white' : 'bg-white text-slate-700'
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

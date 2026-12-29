import { ChevronDown, LogOut, Menu, ShieldCheck, ShieldOff, X, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ROLE_LABEL } from '@/features/auth/roles'
import { useAuth } from '@/features/auth/useAuth'
import type { Role } from '@/types'

import { AideButton } from './AideButton'
import { Logo } from './Logo'
import { SkipLink } from './SkipLink'
import { ThemeSelector } from './ThemeSelector'

export interface NavSection {
  href: `#${string}`
  label: string
  icon: LucideIcon
}

interface AppHeaderProps {
  role: Role
  profil: { nom: string; telephone: string; deux_fa_actif: boolean } | null
  sections: readonly NavSection[]
}

/** En-tête des espaces client et agent : logo, sections de la page et compte. */
export function AppHeader({ role, profil, sections }: AppHeaderProps) {
  const { signOut } = useAuth()
  const [ouvert, setOuvert] = useState(false)
  const conteneur = useRef<HTMLDivElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!ouvert) return
    // Clic ou tabulation en dehors du menu.
    const surSortie = (event: PointerEvent | FocusEvent) => {
      if (!conteneur.current?.contains(event.target as Node)) setOuvert(false)
    }
    const surTouche = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOuvert(false)
      bouton.current?.focus()
    }
    document.addEventListener('pointerdown', surSortie)
    document.addEventListener('keydown', surTouche)
    document.addEventListener('focusin', surSortie)
    return () => {
      document.removeEventListener('pointerdown', surSortie)
      document.removeEventListener('keydown', surTouche)
      document.removeEventListener('focusin', surSortie)
    }
  }, [ouvert])

  const nom = profil?.nom ?? ROLE_LABEL[role]

  return (
    <>
      <SkipLink />
      <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Logo />
          <span className="hidden sm:block">
            <Badge tone="brand">{ROLE_LABEL[role]}</Badge>
          </span>

          <nav aria-label="Sections de la page" className="ml-4 hidden gap-1 lg:flex">
            {sections.map((section) => (
              <a
                key={section.href}
                href={section.href}
                className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-surface-sunken hover:text-brand-700"
              >
                {section.label}
              </a>
            ))}
          </nav>

          <div className="ml-auto">
            <AideButton role={role} />
          </div>
          <div ref={conteneur} className="relative">
            <button
              ref={bouton}
              type="button"
              aria-expanded={ouvert}
              aria-controls={menuId}
              aria-label={`Menu de ${nom}`}
              onClick={() => setOuvert((valeur) => !valeur)}
              className="flex min-h-11 items-center gap-2 rounded-xl px-2 transition hover:bg-surface-sunken"
            >
              <Avatar nom={nom} />
              <span className="hidden text-sm font-semibold text-slate-900 sm:block">{nom}</span>
              <ChevronDown
                aria-hidden="true"
                className={`hidden size-4 text-slate-600 transition-transform lg:block ${ouvert ? 'rotate-180' : ''}`}
              />
              {ouvert ? (
                <X aria-hidden="true" className="size-5 text-slate-700 lg:hidden" />
              ) : (
                <Menu aria-hidden="true" className="size-5 text-slate-700 lg:hidden" />
              )}
            </button>

            {ouvert ? (
              <div
                id={menuId}
                className="absolute right-0 top-full mt-2 max-h-[calc(100dvh-5rem)] w-72 overflow-y-auto origin-top-right animate-menu rounded-2xl border border-line bg-card p-2 shadow-overlay"
              >
                <div className="flex items-center gap-3 p-3">
                  <Avatar nom={nom} className="size-11" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{nom}</p>
                    <p className="text-sm text-slate-600">
                      {profil?.telephone ?? 'Profil indisponible'}
                    </p>
                  </div>
                </div>
                {profil ? (
                  <p className="flex items-center justify-between gap-2 px-3 pb-3 text-xs text-slate-600">
                    Connexion en deux étapes
                    <Badge
                      tone={profil.deux_fa_actif ? 'success' : 'neutral'}
                      icon={profil.deux_fa_actif ? ShieldCheck : ShieldOff}
                    >
                      {profil.deux_fa_actif ? 'Activée' : 'Désactivée'}
                    </Badge>
                  </p>
                ) : null}
                <nav
                  aria-label="Sections de la page"
                  className="border-t border-line py-2 lg:hidden"
                >
                  {sections.map(({ href, label, icon: Icon }) => (
                    <a
                      key={href}
                      href={href}
                      onClick={() => setOuvert(false)}
                      className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-800 hover:bg-surface-sunken"
                    >
                      <Icon aria-hidden="true" className="size-4 text-brand-700" />
                      {label}
                    </a>
                  ))}
                </nav>
                <div className="border-t border-line p-3">
                  <ThemeSelector />
                </div>
                <div className="border-t border-line pt-2">
                  <Button variant="ghost" icon={LogOut} onClick={signOut} className="w-full">
                    Déconnexion
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </header>
    </>
  )
}

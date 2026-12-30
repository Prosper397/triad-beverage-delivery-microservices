import {
  Bike,
  Boxes,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Settings,
  ShieldCheck,
  ShieldOff,
  Truck,
  Users,
  Wine,
  X,
} from 'lucide-react'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'

import { managerApiRoutes } from '@/api'
import { ErreurPage } from '@/components/erreurs/ErreurPage'
import { AideButton } from '@/components/layout/AideButton'
import { Logo } from '@/components/layout/Logo'
import { SkipLink } from '@/components/layout/SkipLink'
import { ThemeSelector } from '@/components/layout/ThemeSelector'
import { Avatar } from '@/components/ui/Avatar'
import { IconButton } from '@/components/ui/Button'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/toastContext'
import { useAuth } from '@/features/auth/useAuth'
import { useApiResource } from '@/hooks/useApiResource'
import { useDialogModal } from '@/hooks/useDialogModal'
import { prechargementAuSurvol } from '@/routes/pages'

import { useManagerDashboardSocket } from '../hooks/useManagerDashboardSocket'
import type { ManagerContext } from '../managerContext'
import { SocketBadge } from './SocketBadge'

const NAVIGATION = [
  { to: '/manager', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/manager/livraisons', label: 'Livraisons', icon: Truck, end: false },
  { to: '/manager/agents', label: 'Agents', icon: Bike, end: false },
  { to: '/manager/clients', label: 'Clients', icon: Users, end: false },
  { to: '/manager/produits', label: 'Produits', icon: Wine, end: false },
  { to: '/manager/stocks', label: 'Stocks', icon: Boxes, end: false },
  { to: '/manager/depots', label: 'Dépôts', icon: MapPin, end: false },
  { to: '/manager/parametres', label: 'Paramètres', icon: Settings, end: false },
] as const

const PAGES_AVEC_VENTES = /^\/manager(\/livraisons)?\/?$/
const REGROUPEMENT_MS = 400

interface SidebarProps {
  profil: { nom: string; telephone: string; deux_fa_actif: boolean } | null
  onNavigate?: () => void
}

function Sidebar({ profil, onNavigate }: SidebarProps) {
  const { signOut } = useAuth()
  return (
    <>
      <nav aria-label="Navigation du gestionnaire" className="mt-8 flex-1 space-y-1">
        {NAVIGATION.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            {...prechargementAuSurvol(to)}
            className={({ isActive }) =>
              `relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition ${
                isActive
                  ? 'bg-brand-50 font-semibold text-brand-700 before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-brand-500'
                  : 'font-medium text-slate-700 hover:bg-surface-sunken hover:text-slate-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  aria-hidden="true"
                  className={`size-5 ${isActive ? 'text-brand-700' : 'text-slate-500'}`}
                />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <ThemeSelector className="mt-6" />
      <div className="mt-4 border-t border-line pt-4">
        <div className="flex items-center gap-3 px-1">
          <Avatar nom={profil?.nom ?? 'Gestionnaire'} className="size-10" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {profil?.nom ?? 'Gestionnaire'}
            </p>
            <p className="text-xs text-slate-600">{profil?.telephone}</p>
          </div>
        </div>
        {profil ? (
          <p className="mt-3 flex items-center gap-2 px-1 text-xs text-slate-600">
            {profil.deux_fa_actif ? (
              <ShieldCheck aria-hidden="true" className="size-4" />
            ) : (
              <ShieldOff aria-hidden="true" className="size-4" />
            )}
            Connexion en deux étapes {profil.deux_fa_actif ? 'activée' : 'désactivée'}
          </p>
        ) : null}
        <button
          type="button"
          onClick={signOut}
          className="mt-3 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-700 transition hover:bg-surface-sunken hover:text-slate-900"
        >
          <LogOut aria-hidden="true" className="size-5 text-slate-500" />
          Déconnexion
        </button>
      </div>
    </>
  )
}

/** Tiroir de navigation mobile. */
function MobileDrawer({
  profil,
  onClose,
}: {
  profil: SidebarProps['profil']
  onClose: () => void
}) {
  const dialog = useDialogModal(onClose)

  return (
    <dialog
      ref={dialog}
      aria-label="Menu"
      className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] animate-drawer bg-card shadow-overlay"
    >
      <div className="flex min-h-full flex-col p-4">
        <div className="flex items-center justify-between">
          <Logo />
          <IconButton icon={X} label="Fermer le menu" onClick={onClose} />
        </div>
        <Sidebar profil={profil} onNavigate={onClose} />
      </div>
    </dialog>
  )
}

/** Cadre du gestionnaire : navigation, profil et connexion temps réel partagés. */
export function ManagerLayout() {
  const { token } = useAuth()
  const toast = useToast()
  const { pathname } = useLocation()
  const profil = useApiResource(managerApiRoutes.me)
  // Requête la plus lourde : seulement sur les deux pages qui l'affichent.
  const ventesUtiles = PAGES_AVEC_VENTES.test(pathname)
  const ventes = useApiResource(managerApiRoutes.sales, ventesUtiles)
  const [menuOuvert, setMenuOuvert] = useState(false)
  const listeners = useRef(new Set<() => void>())
  const contenu = useRef<HTMLElement>(null)
  const pageAffichee = useRef(pathname)
  const rechargement = useRef<number | undefined>(undefined)

  const subscribe = useCallback((listener: () => void) => {
    const courants = listeners.current
    courants.add(listener)
    return () => {
      courants.delete(listener)
    }
  }, [])

  const { status } = useManagerDashboardSocket(token, (message) => {
    if (message.type === 'connected') return
    if (message.message) toast(message.message, 'info')
    // Une rafale d'événements ne déclenche qu'un seul rechargement.
    window.clearTimeout(rechargement.current)
    rechargement.current = window.setTimeout(() => {
      managerApiRoutes.invalidate()
      if (ventesUtiles) void ventes.reload()
      for (const listener of listeners.current) listener()
    }, REGROUPEMENT_MS)
  })

  useEffect(() => () => window.clearTimeout(rechargement.current), [])

  // Changement de page : le lecteur d'écran et le clavier repartent du contenu.
  useEffect(() => {
    if (pageAffichee.current === pathname) return
    pageAffichee.current = pathname
    window.scrollTo(0, 0)
    contenu.current?.focus({ preventScroll: true })
  }, [pathname])

  const contexte: ManagerContext = { profil, ventes, subscribe }

  return (
    <div className="min-h-dvh lg:pl-64">
      <SkipLink />
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col overflow-y-auto border-r border-line bg-card px-4 py-6 lg:flex">
        <div className="px-1">
          <Logo />
        </div>
        <Sidebar profil={profil.data} />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-card px-4 sm:px-6">
        <div className="flex items-center gap-1 sm:gap-2 lg:hidden">
          <IconButton icon={Menu} label="Ouvrir le menu" onClick={() => setMenuOuvert(true)} />
          <Logo />
        </div>
        <p className="hidden text-sm font-medium text-slate-600 lg:block">Espace gestionnaire</p>
        <div className="flex items-center gap-2">
          <SocketBadge status={status} />
          <AideButton role="manager" />
        </div>
      </header>

      <main
        key={pathname}
        ref={contenu}
        id="contenu"
        tabIndex={-1}
        className="mx-auto max-w-7xl animate-page px-4 py-6 sm:px-6 lg:py-8"
      >
        <ErreurPage cle={pathname}>
          <Suspense fallback={<PageSkeleton />}>
            <Outlet context={contexte} />
          </Suspense>
        </ErreurPage>
      </main>

      {menuOuvert ? (
        <MobileDrawer profil={profil.data} onClose={() => setMenuOuvert(false)} />
      ) : null}
    </div>
  )
}

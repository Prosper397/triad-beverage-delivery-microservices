import {
  Bike,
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
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'

import { managerApiRoutes } from '../../api/manager'
import { useAuth } from '../../auth/useAuth'
import { useApiResource } from '../../hooks/useApiResource'
import { useManagerDashboardSocket } from '../../hooks/useManagerDashboardSocket'
import { AideButton } from '../layout/AideButton'
import { Logo } from '../layout/Logo'
import { SkipLink } from '../layout/SkipLink'
import { PageLoader } from '../PageLoader'
import { Avatar } from '../ui/Avatar'
import { IconButton } from '../ui/Button'
import { useToast } from '../ui/toastContext'
import type { ManagerContext } from './managerContext'
import { SocketBadge } from './SocketBadge'

const NAVIGATION = [
  { to: '/manager', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/manager/livraisons', label: 'Livraisons', icon: Truck, end: false },
  { to: '/manager/agents', label: 'Agents', icon: Bike, end: false },
  { to: '/manager/clients', label: 'Clients', icon: Users, end: false },
  { to: '/manager/produits', label: 'Produits', icon: Wine, end: false },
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
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition focus-visible:outline-accent-400 ${
                isActive
                  ? 'bg-brand-600 text-white'
                  : 'text-brand-100 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  aria-hidden="true"
                  className={`size-5 ${isActive ? 'text-accent-400' : ''}`}
                />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-6 border-t border-white/15 pt-4">
        <div className="flex items-center gap-3 px-1">
          <Avatar nom={profil?.nom ?? 'Gestionnaire'} className="size-10" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {profil?.nom ?? 'Gestionnaire'}
            </p>
            <p className="text-xs text-brand-100">{profil?.telephone}</p>
          </div>
        </div>
        {profil ? (
          <p className="mt-3 flex items-center gap-1.5 px-1 text-xs text-brand-100">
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
          className="mt-3 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-brand-100 transition hover:bg-white/10 hover:text-white focus-visible:outline-accent-400"
        >
          <LogOut aria-hidden="true" className="size-5" />
          Déconnexion
        </button>
      </div>
    </>
  )
}

/** Tiroir de navigation mobile : <dialog> gère le focus et la touche Échap. */
function MobileDrawer({ profil, onClose }: { profil: SidebarProps['profil']; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const noeud = dialog.current
    noeud?.showModal()
    return () => noeud?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-label="Menu"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] animate-drawer bg-brand-900"
    >
      <div className="flex min-h-full flex-col p-4">
        <div className="flex items-center justify-between">
          <Logo inverse />
          <IconButton
            icon={X}
            label="Fermer le menu"
            onClick={onClose}
            className="!text-white hover:!bg-white/10"
          />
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

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const contexte: ManagerContext = { profil, ventes, subscribe }

  return (
    <div className="min-h-dvh lg:pl-64">
      <SkipLink />
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col overflow-y-auto bg-brand-900 px-4 py-6 lg:flex">
        <div className="px-1">
          <Logo inverse />
        </div>
        <Sidebar profil={profil.data} />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-linear-to-r from-brand-50/95 via-card/95 to-card/95 px-4 backdrop-blur sm:px-6">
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

      <main key={pathname} id="contenu" tabIndex={-1} className="mx-auto max-w-7xl animate-fade px-4 py-6 sm:px-6 lg:py-8">
        <Suspense fallback={<PageLoader />}>
          <Outlet context={contexte} />
        </Suspense>
      </main>

      {menuOuvert ? (
        <MobileDrawer profil={profil.data} onClose={() => setMenuOuvert(false)} />
      ) : null}
    </div>
  )
}

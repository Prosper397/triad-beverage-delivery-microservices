import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'

import { useAuth } from '../../auth/useAuth'
import { formatLongDate } from '../../utils/format'

const NAV_ITEMS = [
  { to: '/manager', label: 'Tableau de bord', end: true },
  { to: '/manager/livraisons', label: 'Livraisons', end: false },
  { to: '/manager/agents', label: 'Agents', end: false },
  { to: '/manager/clients', label: 'Clients', end: false },
  { to: '/manager/produits', label: 'Produits', end: false },
  { to: '/manager/parametres', label: 'Paramètres', end: false },
] as const

interface DashboardShellProps {
  title: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
}

function navClasses(isActive: boolean): string {
  return `flex items-center gap-2 rounded-lg px-3 py-2 transition ${
    isActive
      ? 'bg-white/10 font-medium text-white'
      : 'text-emerald-100/60 hover:bg-white/5 hover:text-emerald-100'
  }`
}

export function DashboardShell({
  title,
  subtitle,
  actions,
  children,
}: DashboardShellProps) {
  const { user, signOut } = useAuth()

  return (
    <div className="min-h-dvh bg-[#f7f8f5]">
      <aside className="fixed inset-y-0 left-0 hidden w-56 flex-col bg-[#122b22] px-4 py-5 text-sm md:flex">
        <div className="px-2">
          <p className="text-xl font-bold text-white">
            triad<span className="text-accent-500">.</span>
          </p>
          <p className="text-[11px] text-emerald-200">Administration</p>
        </div>

        <nav className="mt-8 space-y-1" aria-label="Navigation gestionnaire">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => navClasses(isActive)}
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isActive ? 'bg-accent-500' : 'bg-current opacity-40'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto rounded-xl bg-white/10 p-3 text-[11px] text-emerald-100/80">
          <p className="font-semibold text-white">Session sécurisée</p>
          <p className="mt-1">Jeton JWT · rôle gestionnaire</p>
        </div>
      </aside>

      <div className="md:pl-56">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-[#f7f8f5]/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-7">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-700 md:hidden">
                triad.
              </p>
              <p className="hidden text-xs capitalize text-slate-500 md:block">
                {formatLongDate()}
              </p>
              <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 md:text-2xl">
                {title}
              </h1>
              <p className="truncate text-[11px] text-slate-400">
                {subtitle ?? formatLongDate()}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {actions}

              <div className="hidden items-center gap-2 sm:flex">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                  G
                </span>
                <span className="hidden lg:block">
                  <span className="block text-xs font-semibold text-slate-800">
                    Gestionnaire
                  </span>
                  <span className="block text-[10px] text-slate-400">
                    Session #{user?.id ?? '—'}
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={signOut}
                aria-label="Se déconnecter"
                className="grid h-8 w-8 place-items-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-100"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"
                  />
                </svg>
              </button>
            </div>
          </div>

          <nav
            className="flex gap-1 overflow-x-auto border-t border-slate-200 bg-white px-3 py-2 md:hidden"
            aria-label="Navigation gestionnaire mobile"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    isActive
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="px-4 py-5 md:px-7 md:py-6">{children}</main>
      </div>
    </div>
  )
}

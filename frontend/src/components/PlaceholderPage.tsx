import { useAuth } from '../auth/useAuth'
import { ROLE_LABEL } from '../auth/roles'
import type { Role } from '../auth/types'

interface PlaceholderPageProps {
  role: Role
  title: string
  description: string
  apiUrl: string
  upcoming: readonly string[]
}

/** Coquille d'espace par rôle : en-tête, session, écrans à connecter, API cible. */
export function PlaceholderPage({
  role,
  title,
  description,
  apiUrl,
  upcoming,
}: PlaceholderPageProps) {
  const { user, signOut } = useAuth()

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-600">
              Triad
            </p>
            <h1 className="truncate text-base font-semibold text-slate-900">
              {ROLE_LABEL[role]}
            </h1>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
          >
            Déconnexion
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-4 px-4 py-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
            <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
              {ROLE_LABEL[role]}
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {description}
          </p>
          {user ? (
            <p className="mt-3 text-[11px] text-slate-400">
              Session active : utilisateur #{user.id}
            </p>
          ) : null}
        </section>

        <section className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Écrans à connecter
          </h3>
          <ul className="mt-3 space-y-2">
            {upcoming.map((item) => (
              <li key={item} className="flex gap-2 text-sm text-slate-600">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-500"
                />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl bg-slate-900 p-4 text-slate-100">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            API cible
          </p>
          <code className="mt-1 block break-all text-xs text-slate-200">
            {apiUrl}
          </code>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
            Squelette uniquement : aucun appel réseau n’est encore effectué.
          </p>
        </section>
      </main>
    </div>
  )
}

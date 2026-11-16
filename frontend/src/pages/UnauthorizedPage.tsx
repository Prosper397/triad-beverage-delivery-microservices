import { Link, Navigate } from 'react-router-dom'

import { useAuth } from '../auth/useAuth'
import { ROLE_HOME } from '../auth/roles'

export function UnauthorizedPage() {
  const { user, signOut } = useAuth()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-5 text-center">
      <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
        403
      </span>
      <h1 className="text-xl font-bold text-slate-900">Accès non autorisé</h1>
      <p className="text-sm leading-relaxed text-slate-500">
        Votre session ne permet pas d’ouvrir cet espace.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          to={ROLE_HOME[user.role]}
          className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          Mon espace
        </Link>
        <button
          type="button"
          onClick={signOut}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
        >
          Se déconnecter
        </button>
      </div>
    </main>
  )
}

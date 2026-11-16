import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { useAuth } from '../auth/useAuth'
import { ROLE_HOME } from '../auth/roles'

interface LocationState {
  from?: string
}

export function LoginPage() {
  const { status, user } = useAuth()
  const location = useLocation()
  const [notice, setNotice] = useState<string | null>(null)

  if (status === 'authenticated' && user) {
    return <Navigate to={ROLE_HOME[user.role]} replace />
  }

  const from = (location.state as LocationState | null)?.from

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(
      'Connexion non branchée : l’appel à /auth/login (puis /auth/2fa/verify) sera ajouté à l’étape suivante.',
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-8">
        <span className="inline-flex items-center rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-700">
          Triad
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Livraison de boissons
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Connectez-vous pour accéder à votre espace client, agent ou
          gestionnaire.
        </p>
        {from ? (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
            Accès protégé : connectez-vous pour continuer vers {from}.
          </p>
        ) : null}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">
            Téléphone
          </span>
          <input
            type="tel"
            name="telephone"
            autoComplete="tel"
            required
            placeholder="+225 07 00 00 00 00"
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">
            Mot de passe
          </span>
          <input
            type="password"
            name="mot_de_passe"
            autoComplete="current-password"
            required
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>

        <button
          type="submit"
          className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          Se connecter
        </button>

        {notice ? (
          <p
            role="status"
            className="rounded-lg bg-slate-100 px-3 py-2 text-xs leading-relaxed text-slate-600"
          >
            {notice}
          </p>
        ) : null}
      </form>

      <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-400">
        Squelette frontend — aucune donnée métier n’est chargée à cette étape.
      </p>
    </main>
  )
}

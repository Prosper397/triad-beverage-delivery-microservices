import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'

import { AUTH_APIS } from '../api'
import { isTwoFactorChallenge, login } from '../api/auth'
import { getErrorMessage } from '../api/errors'
import { ROLE_HOME, ROLE_LABEL, SELECTABLE_ROLES } from '../auth/roles'
import { saveTwoFactorChallenge } from '../auth/twoFactorChallenge'
import type { Role } from '../auth/types'
import { useAuth } from '../auth/useAuth'
import { FormAlert } from '../components/FormAlert'
import { API_URLS } from '../config/env'

interface LocationState {
  from?: string
}

export function LoginPage() {
  const { status, user, signIn } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [role, setRole] = useState<Role>('client')
  const [telephone, setTelephone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (status === 'authenticated' && user) {
    return <Navigate to={ROLE_HOME[user.role]} replace />
  }

  const from = (location.state as LocationState | null)?.from

  function selectRole(next: Role) {
    setRole(next)
    setError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const result = await login(AUTH_APIS[role], {
        telephone: telephone.trim(),
        mot_de_passe: password,
      })

      if (isTwoFactorChallenge(result)) {
        saveTwoFactorChallenge({ tempToken: result.temp_token, role, redirectTo: from })
        navigate('/2fa', { replace: true })
        return
      }

      if (result.role !== role) {
        setError(
          `Ce compte n’appartient pas à l’espace ${ROLE_LABEL[role]}. Choisissez l’espace correspondant à votre rôle.`,
        )
        return
      }

      signIn(result.access_token)
      const destination =
        from && from.startsWith(ROLE_HOME[result.role])
          ? from
          : ROLE_HOME[result.role]
      navigate(destination, { replace: true })
    } catch (caught) {
      setError(getErrorMessage(caught, 'Connexion impossible. Réessayez.'))
    } finally {
      setSubmitting(false)
    }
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
          Choisissez votre espace, puis connectez-vous avec votre téléphone et
          votre mot de passe.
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
        <fieldset>
          <legend className="mb-2 block text-xs font-medium text-slate-600">
            Espace
          </legend>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
            {SELECTABLE_ROLES.map((value) => {
              const selected = value === role
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectRole(value)}
                  className={`rounded-lg px-2 py-2 text-xs font-semibold transition ${
                    selected
                      ? 'bg-white text-brand-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {ROLE_LABEL[value]}
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-center text-[10px] text-slate-400">
            API : {API_URLS[role]}
          </p>
        </fieldset>

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">
            Téléphone
          </span>
          <input
            type="tel"
            name="telephone"
            autoComplete="tel"
            required
            value={telephone}
            onChange={(event) => setTelephone(event.target.value)}
            placeholder="90000001"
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
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Connexion…' : `Se connecter (${ROLE_LABEL[role]})`}
        </button>

        {error ? <FormAlert variant="error">{error}</FormAlert> : null}
      </form>

      <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-400">
        Aucune donnée métier n’est chargée à cette étape : seule
        l’authentification est branchée.
      </p>
    </main>
  )
}

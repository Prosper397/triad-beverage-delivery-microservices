import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import { AUTH_APIS } from '../api'
import { verifyTwoFactor } from '../api/auth'
import { getErrorMessage } from '../api/errors'
import { ROLE_HOME, ROLE_LABEL } from '../auth/roles'
import {
  clearTwoFactorChallenge,
  readTwoFactorChallenge,
} from '../auth/twoFactorChallenge'
import { useAuth } from '../auth/useAuth'
import { FormAlert } from '../components/FormAlert'

export function TwoFactorPage() {
  const { status, user, signIn } = useAuth()
  const navigate = useNavigate()
  const [challenge] = useState(readTwoFactorChallenge)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (status === 'authenticated' && user) {
    return <Navigate to={ROLE_HOME[user.role]} replace />
  }

  if (!challenge) {
    return <Navigate to="/login" replace />
  }

  // Copie non nulle : la narrowing n'est pas conservée dans les closures.
  const activeChallenge = challenge

  function backToLogin() {
    clearTwoFactorChallenge()
    navigate('/login', { replace: true })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const cleaned = code.replace(/\D/g, '')
    if (cleaned.length !== 6) {
      setError('Saisissez le code à 6 chiffres de votre application d’authentification.')
      return
    }

    setSubmitting(true)
    try {
      const result = await verifyTwoFactor(AUTH_APIS[activeChallenge.role], {
        temp_token: activeChallenge.tempToken,
        code: cleaned,
      })

      if (result.role !== activeChallenge.role) {
        setError(
          `Ce compte n’appartient pas à l’espace ${ROLE_LABEL[activeChallenge.role]}. Recommencez depuis l’espace correspondant à votre rôle.`,
        )
        return
      }

      const session = signIn(result.access_token)
      clearTwoFactorChallenge()
      const destination =
        activeChallenge.redirectTo &&
        activeChallenge.redirectTo.startsWith(ROLE_HOME[session.user.role])
          ? activeChallenge.redirectTo
          : ROLE_HOME[session.user.role]
      navigate(destination, { replace: true })
    } catch (caught) {
      setError(
        getErrorMessage(caught, 'Vérification impossible. Vérifiez le code et réessayez.'),
      )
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
          Vérification en deux étapes
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Espace {ROLE_LABEL[activeChallenge.role]}. Ouvrez votre application
          d’authentification et saisissez le code à 6 chiffres.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">
            Code 2FA
          </span>
          <input
            type="text"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            required
            autoFocus
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
            placeholder="123456"
            className="w-full rounded-xl border border-slate-300 px-3 py-3 text-center text-xl tracking-[0.4em] outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Vérification…' : 'Valider le code'}
        </button>

        {error ? <FormAlert variant="error">{error}</FormAlert> : null}

        <button
          type="button"
          onClick={backToLogin}
          className="w-full rounded-xl border border-slate-300 px-4 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
        >
          Revenir à la connexion
        </button>
      </form>

      <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-400">
        Le code temporaire expire rapidement. En cas d’échec, reconnectez-vous
        pour obtenir un nouveau jeton.
      </p>
    </main>
  )
}

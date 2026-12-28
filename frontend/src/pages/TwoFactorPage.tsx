import { ArrowLeft, ShieldCheck } from 'lucide-react'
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
import { AuthLayout } from '../components/auth/AuthLayout'
import { FormAlert } from '../components/FormAlert'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Field'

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
    <AuthLayout>
      <title>Vérification — Triad</title>
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
        <ShieldCheck aria-hidden="true" className="size-6" />
      </span>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Vérification en deux étapes</h1>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        Espace {ROLE_LABEL[activeChallenge.role]}. Saisissez le code à 6 chiffres
        de votre application d’authentification.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <Input
          label="Code de vérification"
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
          hint="Le code change toutes les 30 secondes."
          inputClassName="py-3 text-center text-xl font-semibold tracking-[0.4em]"
        />

        {error ? <FormAlert variant="error">{error}</FormAlert> : null}

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {submitting ? 'Vérification…' : 'Valider le code'}
        </Button>
        <Button variant="ghost" icon={ArrowLeft} onClick={backToLogin} className="w-full">
          Revenir à la connexion
        </Button>
      </form>
    </AuthLayout>
  )
}

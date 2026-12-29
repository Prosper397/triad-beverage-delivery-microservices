import { Bike, Eye, EyeOff, LayoutDashboard, ShoppingBasket } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'

import { AUTH_APIS } from '../api'
import { isTwoFactorChallenge, login } from '../api/auth'
import { getErrorMessage } from '../api/errors'
import { ROLE_HOME, ROLE_LABEL, SELECTABLE_ROLES } from '../auth/roles'
import { saveTwoFactorChallenge } from '../auth/twoFactorChallenge'
import type { Role } from '../auth/types'
import { useAuth } from '../auth/useAuth'
import { AuthLayout } from '../components/auth/AuthLayout'
import { DemoAccounts } from '../components/auth/DemoAccounts'
import { FormAlert } from '../components/FormAlert'
import { Button, IconButton } from '../components/ui/Button'
import { Input } from '../components/ui/Field'

// Le mode « ngrok » est exclu à la compilation : les mots de passe n'y figurent
// pas dans le code livré. Le nom d'hôte couvre tout autre déploiement public.
const AFFICHER_COMPTES_DEMO =
  import.meta.env.MODE !== 'ngrok' &&
  ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)

const ROLE_ICON = {
  client: ShoppingBasket,
  agent: Bike,
  manager: LayoutDashboard,
} as const satisfies Record<Role, unknown>

const ROLE_DESCRIPTION: Record<Role, string> = {
  client: 'Je commande des boissons et je suis mes commandes.',
  agent: 'Je livre les commandes et j’enregistre des ventes.',
  manager: 'Je suis l’activité et je gère le catalogue.',
}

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
  const [visible, setVisible] = useState(false)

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
        telephone: telephone.replace(/\s/g, ''),
        mot_de_passe: password,
      })

      if (isTwoFactorChallenge(result)) {
        saveTwoFactorChallenge({ tempToken: result.temp_token, role, redirectTo: from })
        navigate('/2fa', { replace: true })
        return
      }

      if (result.role !== role) {
        setError(
          `Ce compte n’appartient pas à l’espace ${ROLE_LABEL[role]}. Choisissez un autre espace ci-dessus.`,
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
    <AuthLayout>
      <title>Connexion — Triad</title>
      <h1 className="titre-page w-fit bg-linear-to-r from-brand-700 to-accent-800 bg-clip-text pb-1 text-transparent">
        Bienvenue sur Triad
      </h1>
      <p className="mt-1 text-base text-slate-600">
        Une petite soif ? Vos boissons préférées vous attendent, tout près de chez vous.
      </p>
      {from ? (
        <div className="mt-4">
          <FormAlert variant="info">Connectez-vous pour accéder à cette page.</FormAlert>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-slate-800">Vous êtes…</legend>
          <div className="grid grid-cols-3 gap-2">
            {SELECTABLE_ROLES.map((value) => {
              const selected = value === role
              const Icon = ROLE_ICON[value]
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectRole(value)}
                  className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border-2 px-1 text-xs font-semibold transition active:scale-[0.98] sm:text-sm ${
                    selected
                      ? 'border-brand-500 bg-brand-50 text-brand-700 shadow-card'
                      : 'border-line text-slate-700 hover:border-brand-300 hover:bg-surface hover:shadow-card'
                  }`}
                >
                  <Icon aria-hidden="true" className="size-5" />
                  {ROLE_LABEL[value]}
                </button>
              )
            })}
          </div>
          <p role="status" className="mt-2 text-sm text-slate-600">
            {ROLE_DESCRIPTION[role]}
          </p>
        </fieldset>

        <Input
          label="Téléphone"
          type="tel"
          name="telephone"
          autoComplete="tel"
          required
          value={telephone}
          onChange={(event) => setTelephone(event.target.value)}
          placeholder="90 00 00 00"
        />

        <Input
          label="Mot de passe"
          type={visible ? 'text' : 'password'}
          name="mot_de_passe"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          trailing={
            <IconButton
              icon={visible ? EyeOff : Eye}
              label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              onClick={() => setVisible((valeur) => !valeur)}
            />
          }
        />

        {error ? <FormAlert variant="error">{error}</FormAlert> : null}

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {submitting ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>

      {AFFICHER_COMPTES_DEMO ? (
        <DemoAccounts
          onSelect={(roleDemo, telephoneDemo, motDePasse) => {
            selectRole(roleDemo)
            setTelephone(telephoneDemo)
            setPassword(motDePasse)
          }}
        />
      ) : null}
    </AuthLayout>
  )
}

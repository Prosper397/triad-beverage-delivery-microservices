import { Bike, Eye, EyeOff, LayoutDashboard, ShoppingBasket } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { Button, IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { FormAlert } from '@/components/ui/FormAlert'
import { prechargementAuSurvol } from '@/routes/pages'
import type { Role } from '@/types'

import { AuthLayout } from '../components/AuthLayout'
import { DemoAccounts } from '../components/DemoAccounts'
import { useConnexion } from '../hooks/useConnexion'
import { ROLE_HOME, ROLE_LABEL, SELECTABLE_ROLES } from '../roles'
import { useAuth } from '../useAuth'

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
  const { status, user } = useAuth()
  const location = useLocation()
  const from = (location.state as LocationState | null)?.from
  const connexion = useConnexion(from)

  const [role, setRole] = useState<Role>('client')
  const [telephone, setTelephone] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)

  if (status === 'authenticated' && user) {
    return <Navigate to={ROLE_HOME[user.role]} replace />
  }

  function selectRole(next: Role) {
    setRole(next)
    connexion.effacer()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void connexion.connecter(role, telephone, password)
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
                  {...prechargementAuSurvol(ROLE_HOME[value])}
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

        {connexion.erreur ? <FormAlert variant="error">{connexion.erreur}</FormAlert> : null}

        <Button type="submit" size="lg" loading={connexion.enCours} className="w-full">
          {connexion.enCours ? 'Connexion…' : 'Se connecter'}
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

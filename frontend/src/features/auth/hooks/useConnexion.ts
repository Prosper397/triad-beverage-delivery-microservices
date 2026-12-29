import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { isTwoFactorChallenge, login } from '@/api'
import { useAction } from '@/hooks/useAction'
import type { Role } from '@/types'

import { destinationApresConnexion, ROLE_LABEL } from '../roles'
import { saveTwoFactorChallenge } from '../twoFactorChallenge'
import { useAuth } from '../useAuth'

/** Connexion d'un rôle ; `from` est la page protégée demandée au départ. */
export function useConnexion(from: string | undefined) {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const { enCours, erreur, executer, annuler } = useAction('Connexion impossible. Réessayez.')
  const [mauvaisEspace, setMauvaisEspace] = useState<string | null>(null)

  function effacer(): void {
    setMauvaisEspace(null)
    annuler()
  }

  function connecter(role: Role, telephone: string, motDePasse: string): Promise<void> {
    setMauvaisEspace(null)
    return executer(async (signal) => {
      const reponse = await login(role, {
        telephone: telephone.replace(/\s/g, ''),
        mot_de_passe: motDePasse,
      })
      // Un autre espace a été choisi entre-temps : cette réponse ne compte plus.
      if (signal.aborted) return

      if (isTwoFactorChallenge(reponse)) {
        saveTwoFactorChallenge({ tempToken: reponse.temp_token, role, redirectTo: from })
        await navigate('/2fa', { replace: true })
      } else if (reponse.role !== role) {
        setMauvaisEspace(
          `Ce compte n’appartient pas à l’espace ${ROLE_LABEL[role]}. Choisissez un autre espace ci-dessus.`,
        )
      } else {
        signIn(reponse.access_token)
        await navigate(destinationApresConnexion(role, from), { replace: true })
      }
    })
  }

  return { connecter, enCours, erreur: mauvaisEspace ?? erreur, effacer }
}

import type { Role } from '@/types'

export const ROLE_HOME = {
  client: '/client',
  agent: '/agent',
  manager: '/manager',
} as const satisfies Record<Role, string>

export const ROLE_LABEL: Record<Role, string> = {
  client: 'Client',
  agent: 'Agent',
  manager: 'Gestionnaire',
}

/** Ordre d'affichage du sélecteur de rôle sur /login. */
export const SELECTABLE_ROLES: readonly Role[] = ['client', 'agent', 'manager']

/** Page demandée avant la connexion si elle appartient au rôle, sinon son accueil. */
export function destinationApresConnexion(role: Role, demandee: string | undefined): string {
  return demandee?.startsWith(ROLE_HOME[role]) ? demandee : ROLE_HOME[role]
}

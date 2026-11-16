import type { Role } from './types'

export const ROLE_HOME: Record<Role, string> = {
  client: '/client',
  agent: '/agent',
  manager: '/manager',
}

export const ROLE_LABEL: Record<Role, string> = {
  client: 'Client',
  agent: 'Agent',
  manager: 'Gestionnaire',
}

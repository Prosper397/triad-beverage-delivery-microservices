export type Role = 'client' | 'agent' | 'manager'

export type AuthStatus = 'authenticated' | 'anonymous'

export interface AuthUser {
  /** Identifiant issu du champ JWT `sub`. */
  id: string
  role: Role
}

export interface AuthSession {
  token: string
  user: AuthUser
}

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

export interface AuthSuccessResponse {
  access_token: string
  token_type: string
  role: Role
  user_id: number
}

export interface TwoFactorChallengeResponse {
  requires_2fa: true
  temp_token: string
}

export type LoginResponse = AuthSuccessResponse | TwoFactorChallengeResponse

export interface LoginPayload {
  telephone: string
  mot_de_passe: string
}

export interface TwoFactorPayload {
  temp_token: string
  code: string
}

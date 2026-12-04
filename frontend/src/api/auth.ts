import type { AxiosInstance } from 'axios'

import type { Role } from '../auth/types'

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

export function isTwoFactorChallenge(
  response: LoginResponse,
): response is TwoFactorChallengeResponse {
  return 'requires_2fa' in response && response.requires_2fa === true
}

/** POST /auth/login sur le microservice correspondant au rôle sélectionné. */
export async function login(
  api: AxiosInstance,
  payload: LoginPayload,
): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/auth/login', payload)
  return data
}

/** POST /auth/2fa/verify : échange le jeton temporaire contre un JWT complet. */
export async function verifyTwoFactor(
  api: AxiosInstance,
  payload: TwoFactorPayload,
): Promise<AuthSuccessResponse> {
  const { data } = await api.post<AuthSuccessResponse>('/auth/2fa/verify', payload)
  return data
}

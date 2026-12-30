import type {
  AuthSuccessResponse,
  LoginPayload,
  LoginResponse,
  Role,
  TwoFactorChallengeResponse,
  TwoFactorPayload,
} from '@/types'

import { agentApi, clientApi, managerApi } from './clients'

/** Service d'authentification à interroger selon l'espace choisi sur /login. */
const AUTH_APIS = {
  client: clientApi,
  manager: managerApi,
  agent: agentApi,
} as const satisfies Record<Role, unknown>

export function isTwoFactorChallenge(
  response: LoginResponse,
): response is TwoFactorChallengeResponse {
  return 'requires_2fa' in response && response.requires_2fa === true
}

export async function login(role: Role, payload: LoginPayload): Promise<LoginResponse> {
  const { data } = await AUTH_APIS[role].post<LoginResponse>('/auth/login', payload)
  return data
}

/** Échange le jeton temporaire contre un JWT complet. */
export async function verifyTwoFactor(
  role: Role,
  payload: TwoFactorPayload,
): Promise<AuthSuccessResponse> {
  const { data } = await AUTH_APIS[role].post<AuthSuccessResponse>('/auth/2fa/verify', payload)
  return data
}

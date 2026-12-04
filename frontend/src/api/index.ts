import type { AxiosInstance } from 'axios'

import type { Role } from '../auth/types'
import { API_URLS } from '../config/env'
import { createHttpClient } from './http'

/** Clients HTTP par microservice. Les URLs viennent de frontend/.env. */
export const clientApi = createHttpClient(API_URLS.client)
export const managerApi = createHttpClient(API_URLS.manager)
export const agentApi = createHttpClient(API_URLS.agent)

/** Service d'authentification à interroger selon l'espace choisi sur /login. */
export const AUTH_APIS: Record<Role, AxiosInstance> = {
  client: clientApi,
  manager: managerApi,
  agent: agentApi,
}

export type { ApiError } from './http'

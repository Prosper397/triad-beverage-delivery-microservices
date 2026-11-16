import { API_URLS } from '../config/env'
import { createHttpClient } from './http'

/** Clients HTTP par microservice. Les URLs viennent de frontend/.env. */
export const clientApi = createHttpClient(API_URLS.client)
export const managerApi = createHttpClient(API_URLS.manager)
export const agentApi = createHttpClient(API_URLS.agent)

export type { ApiError } from './http'

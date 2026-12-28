import axios, { AxiosError, type AxiosInstance } from 'axios'

import { AUTH_UNAUTHORIZED_EVENT } from '../auth/events'
import { clearToken, readToken } from '../auth/storage'

export interface ApiError {
  status: number
  message: string
  details?: unknown
}

interface FastApiValidationIssue {
  msg?: string
  loc?: (string | number)[]
}

interface FastApiErrorBody {
  detail?: string | FastApiValidationIssue[]
}

function extractMessage(
  body: FastApiErrorBody | undefined,
  fallback: string,
): string {
  const detail = body?.detail
  if (typeof detail === 'string' && detail.trim()) {
    return detail
  }
  if (Array.isArray(detail)) {
    const messages = detail
      .map((issue) => issue.msg)
      .filter((msg): msg is string => Boolean(msg))
    if (messages.length > 0) {
      return messages.join(' ; ')
    }
  }
  return fallback
}

function toApiError(error: AxiosError<FastApiErrorBody>): ApiError {
  const status = error.response?.status ?? 0

  if (status === 0) {
    return {
      status,
      message:
        error.code === AxiosError.ECONNABORTED
          ? 'Le serveur ne répond pas pour le moment. Réessayez dans un instant.'
          : 'Connexion au serveur impossible. Vérifiez votre connexion internet, puis réessayez.',
    }
  }

  return {
    status,
    message: extractMessage(
      error.response?.data,
      error.message || 'Erreur API inattendue.',
    ),
    details: error.response?.data,
  }
}

/**
 * Crée un client HTTP pour un microservice : injecte le JWT et vide la session
 * sur 401 (hors routes /auth/, où un 401 signifie « identifiants invalides »).
 */
export function createHttpClient(baseURL: string): AxiosInstance {
  const http = axios.create({
    baseURL,
    timeout: 15_000,
    headers: { 'Content-Type': 'application/json' },
  })

  http.interceptors.request.use((config) => {
    const token = readToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  http.interceptors.response.use(
    (response) => response,
    (error: AxiosError<FastApiErrorBody>) => {
      const isAuthRoute = error.config?.url?.includes('/auth/') ?? false
      if (error.response?.status === 401 && !isAuthRoute) {
        clearToken()
        window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT))
      }
      return Promise.reject(toApiError(error))
    },
  )

  return http
}

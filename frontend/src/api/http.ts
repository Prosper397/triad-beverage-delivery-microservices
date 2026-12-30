import { AxiosError, create, isCancel, type AxiosInstance } from 'axios'

import { journaliserErreurApi } from '@/utils/journal'

import { ApiError, NetworkError, ValidationError } from './errors'
import { MESSAGE_INTERNET, MESSAGE_SAISIE, MESSAGE_SERVEUR, traduireMessage } from './messages'
import { AUTH_UNAUTHORIZED_EVENT, clearToken, readToken } from './session'

interface FastApiValidationIssue {
  loc?: (string | number)[]
}

interface FastApiErrorBody {
  detail?: string | FastApiValidationIssue[]
}

function toApiError(error: AxiosError<FastApiErrorBody>): ApiError {
  if (!error.response) {
    const delaiDepasse = error.code === AxiosError.ECONNABORTED
    return new NetworkError(delaiDepasse ? MESSAGE_SERVEUR : MESSAGE_INTERNET, delaiDepasse)
  }

  const { status, data } = error.response
  const detail = data?.detail
  // Validation technique, en anglais : seuls les noms de champs sont conservés.
  if (Array.isArray(detail)) {
    return new ValidationError(
      MESSAGE_SAISIE,
      detail.map(({ loc }) => String(loc?.at(-1) ?? '')),
    )
  }
  const message = typeof detail === 'string' && detail.trim() ? detail : null
  return new ApiError(message ? traduireMessage(message, status) : MESSAGE_SERVEUR, status)
}

/**
 * Crée un client HTTP pour un microservice : injecte le JWT et vide la session
 * sur 401 (hors routes /auth/, où un 401 signifie « identifiants invalides »).
 */
export function createHttpClient(baseURL: string): AxiosInstance {
  const http = create({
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
      // Requête abandonnée par l'interface : ce n'est pas une panne.
      if (isCancel(error)) return Promise.reject(error)
      const isAuthRoute = error.config?.url?.includes('/auth/') ?? false
      if (error.response?.status === 401 && !isAuthRoute) {
        clearToken()
        window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT))
      }
      const erreurApi = toApiError(error)
      journaliserErreurApi({
        methode: error.config?.method?.toUpperCase() ?? '',
        endpoint: `${baseURL}${error.config?.url ?? ''}`,
        statut: erreurApi.status,
        message: erreurApi.message,
      })
      return Promise.reject(erreurApi)
    },
  )

  return http
}

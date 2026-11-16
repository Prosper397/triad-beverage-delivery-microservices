const DEFAULT_URLS = {
  client: 'http://127.0.0.1:8001',
  manager: 'http://127.0.0.1:8000',
  agent: 'http://127.0.0.1:8002',
} as const

/** Nettoie une URL fournie par Vite et applique un défaut local si elle est vide. */
function sanitizeUrl(value: string | undefined, fallback: string): string {
  const candidate = value?.trim()
  if (!candidate) return fallback
  return candidate.replace(/\/+$/, '')
}

export const API_URLS = {
  client: sanitizeUrl(import.meta.env.VITE_API_URL_CLIENT, DEFAULT_URLS.client),
  manager: sanitizeUrl(import.meta.env.VITE_API_URL_MANAGER, DEFAULT_URLS.manager),
  agent: sanitizeUrl(import.meta.env.VITE_API_URL_AGENT, DEFAULT_URLS.agent),
} as const

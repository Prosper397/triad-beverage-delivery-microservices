/**
 * Émis par le client HTTP quand une réponse 401 invalide la session. Le contexte
 * d'authentification l'écoute pour se vider et renvoyer vers /login.
 */
export const AUTH_UNAUTHORIZED_EVENT = 'triad:auth-unauthorized'

const TOKEN_STORAGE_KEY = 'triad.auth.token'

export function readToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function writeToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } catch {
    // Stockage indisponible (navigation privée stricte) : la session reste en mémoire.
  }
}

export function clearToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Rien à faire si le stockage est inaccessible.
  }
}

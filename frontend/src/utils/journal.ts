/**
 * Journal de développement. Le corps des fonctions disparaît du build de
 * production : rien n'y est écrit dans la console de l'utilisateur.
 */
/* oxlint-disable no-console */

export interface ErreurApiJournalisee {
  methode: string
  endpoint: string
  statut: number
  message: string
}

export function journaliserErreurApi(erreur: ErreurApiJournalisee): void {
  if (import.meta.env.DEV) console.warn('[api]', erreur)
}

export function journaliserErreurAffichage(identifiant: string, erreur: unknown): void {
  if (import.meta.env.DEV) console.error(`[affichage ${identifiant}]`, erreur)
}

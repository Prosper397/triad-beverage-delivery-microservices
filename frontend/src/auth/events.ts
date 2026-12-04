/**
 * Événement émis par le client HTTP lorsqu'une réponse 401 invalide la session.
 * Le contexte d'authentification l'écoute pour se vider et laisser le routeur
 * rediriger vers /login.
 */
export const AUTH_UNAUTHORIZED_EVENT = 'triad:auth-unauthorized'

export const MESSAGE_SERVEUR = 'Le serveur ne répond pas pour le moment. Réessayez dans un instant.'
export const MESSAGE_INTERNET =
  'Connexion au serveur impossible. Vérifiez votre connexion internet, puis réessayez.'
const MESSAGE_CARTE =
  'Le service de carte ne répond pas pour le moment. Vous pouvez continuer sans lui.'
export const MESSAGE_SAISIE = 'Certaines informations sont incorrectes. Vérifiez votre saisie.'

const SESSION_EXPIREE = 'Votre session a expiré. Reconnectez-vous.'
const CODE_INVALIDE = 'Ce code n’est pas valable. Vérifiez-le ou attendez le suivant.'

/** Messages de l'API réécrits pour un public non technique. */
const MESSAGES: Record<string, string> = {
  'Identifiants invalides':
    'Numéro de téléphone ou mot de passe incorrect. Vérifiez aussi l’espace choisi.',
  'Code invalide': CODE_INVALIDE,
  'Code 2FA invalide': CODE_INVALIDE,
  'Jeton 2FA invalide': 'Le délai est dépassé. Revenez à la connexion et recommencez.',
  'Jeton invalide': SESSION_EXPIREE,
  'Jeton expiré': SESSION_EXPIREE,
  'Authentification requise': SESSION_EXPIREE,
  'Utilisateur introuvable': SESSION_EXPIREE,
  'Accès refusé': 'Votre compte ne permet pas de faire cette action.',
  'Livraison déjà prise': 'Un autre agent a déjà pris cette livraison. Actualisez la liste.',
  'Livraison introuvable': 'Cette livraison n’existe plus. Actualisez la liste.',
  'Compte non agent': 'Ce compte n’est pas un compte agent. Choisissez un autre espace.',
  'Compte non client': 'Ce compte n’est pas un compte client. Choisissez un autre espace.',
  'Panier vide': 'Votre panier est vide. Ajoutez au moins une boisson.',
  'Adresse introuvable.': 'Adresse introuvable. Essayez avec le nom du quartier et de la ville.',
  'Produit utilisé dans des livraisons : suppression impossible.':
    'Ce produit figure dans des commandes : il ne peut pas être supprimé.',
  'Dépôt utilisé dans des livraisons : suppression impossible.':
    'Ce point de dépôt figure dans des commandes : il ne peut pas être supprimé.',
}

const HORS_ZONE = /^Hors de la zone de livraison \(([\d.]+) km > ([\d.]+) km\)/
const TROP_LOIN = /éloignée du (client|dépôt) \(([\d.]+) km > ([\d.]+) km\)/

const enFrancais = (nombre: string) => nombre.replace('.', ',')

/** Une panne (5xx) ne montre jamais le détail technique renvoyé par le serveur. */
export function traduireMessage(message: string, status: number): string {
  if (status >= 500) {
    return /cartographie|géocodage|itinéraire/i.test(message) ? MESSAGE_CARTE : MESSAGE_SERVEUR
  }
  const [, eloignement, zone] = HORS_ZONE.exec(message) ?? []
  if (eloignement && zone) {
    return `Vous êtes à ${enFrancais(eloignement)} km du point de dépôt. Nous livrons jusqu’à ${enFrancais(zone)} km : choisissez un point plus proche.`
  }
  const [, lieu, distance, maximum] = TROP_LOIN.exec(message) ?? []
  if (lieu && distance && maximum) {
    return `Vous êtes à ${enFrancais(distance)} km du ${lieu === 'client' ? 'client' : 'point de dépôt'} (${enFrancais(maximum)} km maximum). Rapprochez-vous, puis réessayez.`
  }
  if (message.startsWith('Itinéraire introuvable')) {
    return 'Aucun trajet trouvé entre ces deux endroits.'
  }
  return MESSAGES[message] ?? message
}

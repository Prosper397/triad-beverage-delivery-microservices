import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'

import App from '@/App'
import { writeToken } from '@/api'
import type { Livraison, ObjectifsAgent } from '@/types'

import { COCA, jeton, quand, recues } from './fausseApi'

const LIVRAISON: Livraison = {
  id: 51,
  statut: 'en_attente',
  montant_percu: 800,
  point_depot: 'Lomé Centre',
  date_heure: '2026-12-29T10:00:00',
  client_telephone: '90000001',
  point_depot_id: 1,
  depot_adresse: null,
  depot_latitude: 6.13,
  depot_longitude: 1.22,
  latitude: null,
  longitude: null,
  distance_agent_depot_km: null,
  distance_depot_client_km: null,
  lignes: [{ produit_id: 1, quantite: 2, prix_unitaire: 400 }],
}

const onglet = (nom: RegExp) => screen.getByRole('tab', { name: nom })
const titres = () => screen.getAllByRole('heading', { name: /^Commande #/ })

beforeEach(() => {
  quand('GET /agent/me', {
    corps: { id: 1, nom: 'Kossi', telephone: '90000002', role: 'agent', deux_fa_actif: false },
  })
  quand('GET /agent/livraisons/disponibles', { corps: [LIVRAISON] })
  for (const route of ['tournee', 'livraisons/terminees', 'mes-ventes', 'points-depot']) {
    quand(`GET /agent/${route}`, { corps: [] })
  }
  quand('GET /agent/produits', { corps: [COCA] })
  writeToken(jeton('agent'))
})

/** Appuie sur « Prendre en charge » et retient la réponse du serveur. */
async function prendre(statut: number, corps: unknown) {
  const { promise, resolve } = Promise.withResolvers<void>()
  quand('POST /agent/livraisons/51/prendre', { statut, corps, apres: promise })
  render(<App />)
  const [premier] = await screen.findAllByRole('button', { name: 'Prendre en charge' })
  if (!premier) throw new Error('Aucune livraison à prendre.')
  await userEvent.click(premier)
  return resolve
}

test('la livraison passe dans la tournée sans attendre le serveur', async () => {
  const enCours = { ...LIVRAISON, statut: 'en_cours' }
  const laisserRepondre = await prendre(200, enCours)

  expect(onglet(/Ma tournée/).textContent).toContain('1')
  expect(screen.queryByRole('button', { name: 'Prendre en charge' })).toBeNull()

  quand('GET /agent/livraisons/disponibles', { corps: [] })
  quand('GET /agent/tournee', { corps: [enCours] })
  laisserRepondre()

  await screen.findByText('Commande #51 ajoutée à votre tournée')
  await userEvent.click(onglet(/Ma tournée/))
  await screen.findByRole('heading', { name: 'Commande #51' })
})

test('un refus remet la livraison à sa place et prévient l’agent', async () => {
  quand('GET /agent/livraisons/disponibles', { corps: [LIVRAISON, { ...LIVRAISON, id: 52 }] })
  const laisserRepondre = await prendre(409, { detail: 'Livraison déjà prise' })
  expect(titres().map((titre) => titre.textContent)).toEqual(['Commande #52'])

  // Le rechargement qui suit reste en attente : seul le retour arrière peut agir.
  const jamais = Promise.withResolvers<void>().promise
  quand('GET /agent/livraisons/disponibles', { corps: [], apres: jamais })
  quand('GET /agent/tournee', { corps: [], apres: jamais })
  laisserRepondre()

  const message = await screen.findByText(/^Prise en charge impossible\./)
  expect(message.closest('[role=alert]')).not.toBeNull()
  await waitFor(() =>
    expect(titres().map((titre) => titre.textContent)).toEqual(['Commande #51', 'Commande #52']),
  )
  expect(onglet(/Ma tournée/).textContent).not.toContain('1')
  // Un envoi n'est jamais relancé.
  expect(recues.filter(({ cle }) => cle.startsWith('POST'))).toHaveLength(1)
})

test('au plafond, la prise en charge est bloquée et expliquée', async () => {
  const enCours = [61, 62, 63].map((id) => ({ ...LIVRAISON, id, statut: 'en_cours' }))
  quand('GET /agent/tournee', { corps: enCours })
  quand('GET /agent/objectifs', {
    corps: {
      date: '2026-12-29',
      ventes_jour: 0,
      chiffre_affaires_jour: 0,
      livraisons_faites_jour: 0,
      livraisons_en_cours: 3,
      max_livraisons_en_cours: 3,
      objectif_livraisons: 12,
      pourcentage_objectif: 0,
    } satisfies ObjectifsAgent,
  })
  render(<App />)

  const explication = await screen.findByText(/^Vous avez déjà 3 livraisons en cours\./)
  const bouton = screen.getByRole<HTMLButtonElement>('button', { name: 'Prendre en charge' })
  expect(bouton.disabled).toBe(true)
  const raison = document.getElementById(bouton.getAttribute('aria-describedby') ?? '')
  expect(raison?.contains(explication)).toBe(true)
})

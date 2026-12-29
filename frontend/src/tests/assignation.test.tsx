import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'

import App from '@/App'
import { writeToken } from '@/api'
import type { AgentGestion, Sale } from '@/types'

import { jeton, quand, recues } from './fausseApi'

const VENTE: Sale = {
  id: 51,
  date_heure: '2026-12-29T10:00:00',
  statut: 'en_attente',
  montant_percu: 800,
  client_telephone: '90000001',
  agent: null,
  point_depot: 'Lomé Centre',
  adresse: null,
  quantite: 2,
  latitude: 6.13,
  longitude: 1.22,
}

const agent = (id: number, nom: string, livraisons_en_cours: number): AgentGestion => ({
  id,
  nom,
  telephone: `9000001${id}`,
  ventes_livrees: 0,
  livraisons_en_cours,
  chiffre_affaires: 0,
  derniere_livraison: null,
})

/** Temps réel absent : la page doit fonctionner sans lui. */
class SocketMuet {
  addEventListener() {}
  close() {}
}

beforeEach(() => {
  vi.stubGlobal('WebSocket', SocketMuet)
  quand('GET /manager/me', {
    corps: { id: 9, nom: 'Afi', telephone: '90000003', role: 'manager', deux_fa_actif: false },
  })
  quand('GET /manager/ventes', { corps: [VENTE, { ...VENTE, id: 50, statut: 'livree' }] })
  quand('GET /manager/agents', { corps: [agent(1, 'Kossi', 3), agent(2, 'Yao', 0)] })
  quand('GET /manager/parametres', {
    corps: {
      distance_max_km: 1,
      zone_livraison_km: 10,
      objectif_livraisons_jour: 12,
      max_livraisons_en_cours: 3,
    },
  })
  writeToken(jeton('manager'))
  window.history.replaceState(null, '', '/manager/livraisons')
})

test('le gestionnaire assigne une livraison en attente à un agent', async () => {
  quand('POST /manager/livraisons/51/assigner', {
    corps: {
      id: 51,
      statut: 'en_cours',
      agent_id: 2,
      message: 'Livraison #51 assignée à Yao',
      avertissement: null,
    },
  })
  render(<App />)

  await userEvent.click(await screen.findByRole('button', { name: 'Assigner la livraison #51' }))
  // Une livraison terminée ne peut plus être assignée.
  expect(screen.queryByRole('button', { name: 'Assigner la livraison #50' })).toBeNull()

  const fenetre = await screen.findByRole('dialog', { name: 'Assigner la livraison #51' })
  await within(fenetre).findByText(/maximum conseillé atteint/)
  const lignes = within(fenetre).getAllByRole('listitem')
  expect(lignes[0]?.textContent).toContain('Yao')
  expect(lignes[1]?.textContent).toContain('Kossi')

  await userEvent.click(within(fenetre).getByRole('button', { name: 'Assigner à Yao' }))
  await screen.findByText('Livraison #51 assignée à Yao')
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(recues.find(({ cle }) => cle.startsWith('POST'))?.corps).toEqual({ agent_id: 2 })
})

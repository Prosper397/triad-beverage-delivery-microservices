import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'

import App from '@/App'
import { readToken } from '@/api'

import { jeton, preparerClient, quand, recues } from './fausseApi'

async function seConnecter() {
  const utilisateur = userEvent.setup()
  render(<App />)
  await utilisateur.type(await screen.findByLabelText('Téléphone'), '90 00 00 01')
  await utilisateur.type(screen.getByLabelText('Mot de passe'), 'secret')
  await utilisateur.click(screen.getByRole('button', { name: 'Se connecter' }))
}

test('un client se connecte et arrive dans son espace', async () => {
  preparerClient()
  const access_token = jeton('client')
  quand('POST /client/auth/login', {
    corps: { access_token, token_type: 'bearer', role: 'client', user_id: 1 },
  })

  await seConnecter()

  await screen.findByRole('heading', { name: 'Bonjour, Awa' })
  expect(window.location.pathname).toBe('/client')
  expect(readToken()).toBe(access_token)
  expect(recues[0]).toEqual({
    cle: 'POST /client/auth/login',
    corps: { telephone: '90000001', mot_de_passe: 'secret' },
  })
})

test('un mot de passe refusé est expliqué, sans ouvrir de session', async () => {
  quand('POST /client/auth/login', { statut: 401, corps: { detail: 'Identifiants invalides' } })

  await seConnecter()

  const alerte = await screen.findByText(/mot de passe incorrect/)
  expect(alerte.closest('[role=alert]')).not.toBeNull()
  expect(window.location.pathname).toBe('/login')
  expect(readToken()).toBeNull()
  expect(recues).toHaveLength(1)
})

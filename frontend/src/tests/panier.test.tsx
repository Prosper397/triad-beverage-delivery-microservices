import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'

import App from '@/App'
import { writeToken } from '@/api'

import { jeton, preparerClient } from './fausseApi'

test('les boissons ajoutées se retrouvent dans le panier avec le bon total', async () => {
  preparerClient()
  writeToken(jeton('client'))
  const utilisateur = userEvent.setup()
  render(<App />)

  const ajouterCoca = await screen.findByRole('button', { name: 'Ajouter Coca-Cola 33cl' })
  const panier = document.querySelector<HTMLElement>('#panier')
  if (!panier) throw new Error('Panier absent.')
  within(panier).getByText('Votre panier est vide')

  await utilisateur.click(ajouterCoca)
  await utilisateur.click(ajouterCoca)
  await utilisateur.click(screen.getByRole('button', { name: 'Ajouter Bissap 50cl' }))

  within(panier).getByText('Coca-Cola 33cl')
  within(panier).getByText('Bissap 50cl')
  within(panier).getByText('3 articles')
  expect(panier.textContent?.replace(/\s/g, '')).toContain('Total1300FCFA')

  await utilisateur.click(
    within(panier).getByRole('button', { name: 'Retirer Bissap 50cl (panier)' }),
  )
  expect(within(panier).queryByText('Bissap 50cl')).toBeNull()
  within(panier).getByText('2 articles')
})

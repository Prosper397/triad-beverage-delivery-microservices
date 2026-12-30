import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'

import App from '@/App'
import { writeToken } from '@/api'

import { BISSAP, COCA, jeton, preparerClient, quand, recues } from './fausseApi'

const depot = (id: number, nom: string) => ({
  id,
  nom,
  adresse: 'Lomé',
  latitude: 6.13,
  longitude: 1.22,
})

const bouton = (nom: string) => screen.getByRole<HTMLButtonElement>('button', { name: nom })

test('le stock du dépôt limite le panier, même après un changement de dépôt', async () => {
  preparerClient()
  quand('GET /client/points-depot', { corps: [depot(1, 'Dépôt A'), depot(2, 'Dépôt B')] })
  quand('GET /client/points-depot/1/stocks', { corps: [{ produit_id: COCA.id, quantite: 2 }] })
  quand('GET /client/points-depot/2/stocks', { corps: [{ produit_id: COCA.id, quantite: 1 }] })
  writeToken(jeton('client'))
  const utilisateur = userEvent.setup()
  render(<App />)

  await screen.findByText('Plus que 2 en stock')
  // Bissap n'a pas de ligne de stock dans ce dépôt.
  screen.getByText('Rupture de stock')
  expect(bouton(`Ajouter ${BISSAP.nom}`).disabled).toBe(true)

  await utilisateur.click(bouton(`Ajouter ${COCA.nom}`))
  expect(bouton(`Ajouter ${COCA.nom}`).disabled).toBe(false)
  await utilisateur.click(bouton(`Ajouter ${COCA.nom}`))
  expect(bouton(`Ajouter ${COCA.nom}`).disabled).toBe(true)

  await utilisateur.selectOptions(screen.getByRole('combobox', { name: /dépôt/i }), '2')
  const panier = document.querySelector<HTMLElement>('#panier')
  if (!panier) throw new Error('Panier absent.')
  await within(panier).findByText('Seulement 1 en stock')

  await utilisateur.click(within(panier).getByRole('button', { name: 'Ajuster au stock' }))
  within(panier).getByText('1 article')
  expect(within(panier).queryByText('Seulement 1 en stock')).toBeNull()
})

test('le gestionnaire réapprovisionne un produit en rupture', async () => {
  const stock = {
    point_depot_id: 1,
    point_depot: 'Dépôt A',
    produit_id: COCA.id,
    produit: COCA.nom,
    type: 'soda',
    image_url: null,
    quantite: 0,
    seuil_alerte: 5,
    niveau: 'rupture',
  }
  const route = `POST /manager/stocks/1/${COCA.id}/reapprovisionner`
  // « Awooyo » passerait devant si la ligne réapprovisionnée changeait de place.
  const autre = { ...stock, produit_id: 9, produit: 'Awooyo 33cl', quantite: 30, niveau: 'ok' }
  quand('GET /manager/stocks', { corps: [autre, stock] })
  quand(route, { corps: { ...stock, quantite: 10, niveau: 'ok' } })
  writeToken(jeton('manager'))
  window.history.pushState({}, '', '/manager/stocks')
  const utilisateur = userEvent.setup()
  render(<App />)

  const tableau = await screen.findByRole('table')
  within(tableau).getByText('Rupture')
  await utilisateur.click(
    within(tableau).getByRole('button', { name: `Ajouter 10 : ${COCA.nom}, Dépôt A` }),
  )

  await waitFor(() => expect(within(tableau).getAllByText('Suffisant')).toHaveLength(2))
  expect(within(tableau).getAllByRole('row')[1]?.textContent).toContain(COCA.nom)
  expect(recues.find(({ cle }) => cle === route)?.corps).toEqual({ quantite: 10 })
})

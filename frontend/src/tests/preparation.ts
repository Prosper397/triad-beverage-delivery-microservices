import { cleanup, configure } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

import { reinitialiserApi } from './fausseApi'

// Les pages sont téléchargées à la demande : la première peut prendre du temps.
configure({ asyncUtilTimeout: 10_000 })

// Les vrais clients HTTP (jeton, traduction des erreurs), sans réseau.
vi.mock('@/api/clients', async () => {
  const { createHttpClient } = await import('@/api/http')
  const { repondre } = await import('./fausseApi')
  const creer = (service: string) => {
    const http = createHttpClient(`/${service}`)
    http.defaults.adapter = repondre
    return http
  }
  return { clientApi: creer('client'), agentApi: creer('agent'), managerApi: creer('manager') }
})

// Absents de jsdom. Les observateurs ne signalent rien : les cartes ne se chargent pas.
class ObservateurMuet {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('IntersectionObserver', ObservateurMuet)
vi.stubGlobal('ResizeObserver', ObservateurMuet)
vi.stubGlobal('matchMedia', () => ({
  matches: false,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
}))
Element.prototype.scrollIntoView = () => undefined
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true
}
HTMLDialogElement.prototype.close = function close() {
  this.open = false
}
window.scrollTo = () => undefined

beforeEach(() => {
  reinitialiserApi()
  localStorage.clear()
  sessionStorage.clear()
  window.history.replaceState(null, '', '/')
})
afterEach(cleanup)

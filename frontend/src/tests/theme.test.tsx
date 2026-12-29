import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'

import { ThemeSelector } from '@/components/layout/ThemeSelector'

import pageHtml from '../../index.html?raw'

/** Exécute le script d'index.html, comme au chargement de la page. */
function rechargerPage() {
  const page = new DOMParser().parseFromString(pageHtml, 'text/html')
  const meta = page.querySelector('meta[name=theme-color]')
  const source = page.querySelector('head script:not([src])')?.textContent
  if (!meta || !source) throw new Error('index.html : script de thème introuvable.')
  delete document.documentElement.dataset.theme
  document.head.replaceChildren(document.importNode(meta))
  const script = document.createElement('script')
  script.textContent = source
  document.head.append(script)
}

test('le thème choisi est appliqué et retrouvé après rechargement', async () => {
  const { unmount } = render(<ThemeSelector />)
  await userEvent.click(screen.getByRole('radio', { name: 'Bissap' }))

  expect(document.documentElement.dataset.theme).toBe('bissap')
  expect(localStorage.getItem('triad-theme')).toBe('bissap')

  unmount()
  rechargerPage()
  render(<ThemeSelector />)

  expect(document.documentElement.dataset.theme).toBe('bissap')
  expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Bissap' }).checked).toBe(true)
  expect(document.querySelector<HTMLMetaElement>('meta[name=theme-color]')?.content).toBe('#fffafa')
})

import { useSyncExternalStore } from 'react'

/** Ambiances proposées. Les couleurs complètes sont dans index.css, par `data-theme`. */
export const THEMES = [
  { id: 'foret', nom: 'Forêt', fond: '#faf7f2', accent: '#145c45', second: '#f28c28' },
  { id: 'tropique', nom: 'Tropique', fond: '#fdf6ec', accent: '#e07a1f', second: '#2b9a72' },
  { id: 'nuit', nom: 'Nuit douce', fond: '#1c1917', accent: '#e6a23c', second: '#3f9072' },
  { id: 'bissap', nom: 'Bissap', fond: '#fdf3f4', accent: '#9b2c4a', second: '#c99a2e' },
] as const

export type ThemeId = (typeof THEMES)[number]['id']

/** Même clé que le script d'index.html, qui applique le thème avant le premier rendu. */
const CLE = 'triad-theme'
const abonnes = new Set<() => void>()

function estTheme(valeur: string | null | undefined): valeur is ThemeId {
  return THEMES.some(({ id }) => id === valeur)
}

function lire(): ThemeId {
  const actuel = document.documentElement.dataset.theme
  return estTheme(actuel) ? actuel : 'foret'
}

function appliquer(theme: ThemeId): void {
  const racine = document.documentElement
  racine.dataset.theme = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(racine).getPropertyValue('--color-card').trim())
  for (const prevenir of abonnes) prevenir()
}

/** Au démarrage : accorde la barre du navigateur mobile au thème déjà appliqué. */
export function initialiserTheme(): void {
  appliquer(lire())
}

export function choisirTheme(theme: ThemeId): void {
  appliquer(theme)
  try {
    localStorage.setItem(CLE, theme)
  } catch {
    // Stockage refusé (navigation privée) : le thème vaut pour cette visite.
  }
}

// Un autre onglet a changé de thème : celui-ci suit.
window.addEventListener('storage', ({ key, newValue }) => {
  if (key === CLE && estTheme(newValue)) appliquer(newValue)
})

function abonner(prevenir: () => void): () => void {
  abonnes.add(prevenir)
  return () => abonnes.delete(prevenir)
}

export function useTheme(): ThemeId {
  return useSyncExternalStore(abonner, lire)
}

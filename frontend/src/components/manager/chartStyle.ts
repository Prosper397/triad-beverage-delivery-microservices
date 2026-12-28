/** Réglages communs aux graphiques : une seule série, une seule teinte. */
export const COULEUR_SERIE = '#1d7a5c'
export const COULEUR_GRILLE = '#e5e1d6'
export const TICK = { fill: '#475569', fontSize: 12 } as const
export const INFOBULLE = {
  cursor: { fill: '#efece3' },
  contentStyle: {
    borderRadius: 12,
    borderColor: COULEUR_GRILLE,
    fontSize: 13,
    color: '#0f172a',
  },
  itemStyle: { color: '#0f172a' },
} as const

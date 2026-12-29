/** Réglages communs aux graphiques : vert doux, et orange pour la barre à retenir. */
export const COULEUR_SERIE = '#2b9a72'
export const COULEUR_REPERE = '#d9741a'
export const COULEUR_PISTE = '#e8f5ee'
export const COULEUR_GRILLE = '#ebe3d5'
export const TICK = { fill: '#56605a', fontSize: 12 } as const
export const INFOBULLE = {
  cursor: { fill: '#f3ede2', opacity: 0.6 },
  contentStyle: {
    borderRadius: 12,
    borderColor: COULEUR_GRILLE,
    backgroundColor: '#fffdf9',
    fontSize: 13,
    color: '#1c2621',
    boxShadow: '0 10px 24px -8px rgb(92 64 24 / 0.18)',
    padding: '8px 12px',
  },
  labelStyle: { fontWeight: 600 },
  itemStyle: { color: '#1c2621' },
} as const

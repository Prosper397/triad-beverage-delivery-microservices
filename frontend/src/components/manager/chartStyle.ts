import { cleType } from '../../utils/catalogue'

/** Couleurs lues dans le thème actif (index.css). Ventes par jour, et meilleur jour. */
export const COULEUR_SERIE = 'var(--graph-serie)'
export const COULEUR_REPERE = 'var(--graph-repere)'
/** Piste neutre : seule la barre porte la couleur. */
export const COULEUR_PISTE = 'var(--color-surface-sunken)'

/**
 * Une teinte par type de boisson, de la même famille que son badge. Toujours
 * accompagnée de l'icône du type : la couleur seule ne suffit pas à un daltonien.
 */
const COULEURS_TYPE: Record<string, string> = {
  soda: 'var(--graph-soda)',
  jus: 'var(--graph-jus)',
  eau: 'var(--graph-eau)',
  biere: 'var(--graph-biere)',
  energisant: 'var(--graph-energisant)',
  laitier: 'var(--graph-laitier)',
}
const COULEUR_AUTRE = 'var(--color-line-strong)'

export function couleurType(type: string | undefined): string {
  return COULEURS_TYPE[cleType(type ?? '')] ?? COULEUR_AUTRE
}

export const COULEUR_GRILLE = 'var(--color-line)'
export const TICK = { fill: 'var(--color-slate-600)', fontSize: 12 } as const
export const INFOBULLE = {
  cursor: { fill: 'var(--color-surface-sunken)', opacity: 0.6 },
  contentStyle: {
    borderRadius: 12,
    borderColor: COULEUR_GRILLE,
    backgroundColor: 'var(--color-card)',
    fontSize: 13,
    color: 'var(--color-slate-900)',
    boxShadow: 'var(--shadow-raised)',
    padding: '8px 12px',
  },
  labelStyle: { fontWeight: 600 },
  itemStyle: { color: 'var(--color-slate-900)' },
} as const

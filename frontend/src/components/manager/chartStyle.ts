import { cleType } from '../../utils/catalogue'

/** Ventes par jour : vert doux, et orange pour le meilleur jour. */
export const COULEUR_SERIE = '#2b9a72'
export const COULEUR_REPERE = '#d9741a'
/** Piste neutre : seule la barre porte la couleur. */
export const COULEUR_PISTE = '#f3ede2'

/**
 * Une teinte par type de boisson, de la même famille que son badge. Toujours
 * accompagnée de l'icône du type : la couleur seule ne suffit pas à un daltonien.
 */
const COULEURS_TYPE: Record<string, string> = {
  soda: '#cf5f1e',
  jus: '#dba11a',
  eau: '#3570b8',
  biere: '#2b9a72',
  energisant: '#a07fdc',
  laitier: '#b03d80',
}
const COULEUR_AUTRE = '#8a8778'

export function couleurType(type: string | undefined): string {
  return COULEURS_TYPE[cleType(type ?? '')] ?? COULEUR_AUTRE
}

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

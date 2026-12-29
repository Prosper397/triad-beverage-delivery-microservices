import { Component, type ReactNode } from 'react'

import { journaliserErreurAffichage } from '@/utils/journal'

interface ErrorBoundaryProps {
  /** Affichage de remplacement ; `reessayer` relance le rendu de la partie en échec. */
  secours: (identifiant: string, reessayer: () => void) => ReactNode
  /** Quand cette valeur change (page, donnée), l'erreur est oubliée. */
  cle?: unknown
  children: ReactNode
}

interface ErrorBoundaryState {
  identifiant: string | null
  cle: unknown
}

/**
 * Code court calculé depuis l'erreur : le même défaut donne toujours le même code,
 * ce qui permet de le retrouver. Sans 0, O, 1 ni I, faciles à confondre.
 */
function identifier(erreur: unknown): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let empreinte = 0x811c9dc5
  for (const caractere of String(erreur)) {
    empreinte = Math.imul(empreinte ^ (caractere.codePointAt(0) ?? 0), 0x01000193) >>> 0
  }
  return Array.from({ length: 6 }, (_, rang) =>
    alphabet.charAt((empreinte >>> (rang * 5)) % alphabet.length),
  ).join('')
}

/** Retient une erreur de rendu : le reste de l'écran continue de fonctionner. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { identifiant: null, cle: this.props.cle }

  static getDerivedStateFromError(erreur: unknown): Partial<ErrorBoundaryState> {
    return { identifiant: identifier(erreur) }
  }

  static getDerivedStateFromProps(
    { cle }: ErrorBoundaryProps,
    state: ErrorBoundaryState,
  ): Partial<ErrorBoundaryState> | null {
    return cle === state.cle ? null : { identifiant: null, cle }
  }

  override componentDidCatch(erreur: unknown): void {
    if (this.state.identifiant) journaliserErreurAffichage(this.state.identifiant, erreur)
  }

  reessayer = (): void => this.setState({ identifiant: null })

  override render(): ReactNode {
    const { identifiant } = this.state
    return identifiant === null
      ? this.props.children
      : this.props.secours(identifiant, this.reessayer)
  }
}

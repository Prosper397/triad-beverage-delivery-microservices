import { RotateCw, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/Button'

import { ErrorBoundary } from './ErrorBoundary'

interface ErreurSectionProps {
  /** Nom de la section, repris dans le message : « Mes commandes ». */
  nom: string
  /** Donnée affichée : une nouvelle valeur relance l'affichage. */
  cle?: unknown
  children: ReactNode
}

/** Isole une section : si elle échoue, le reste de la page reste utilisable. */
export function ErreurSection({ nom, cle, children }: ErreurSectionProps) {
  return (
    <ErrorBoundary
      cle={cle}
      secours={(identifiant, reessayer) => (
        <div
          role="alert"
          className="flex h-full flex-col items-center justify-center rounded-2xl border border-line bg-card px-4 py-8 text-center shadow-card"
        >
          <TriangleAlert aria-hidden="true" className="size-6 text-warning" />
          <p className="mt-2 text-sm font-semibold text-slate-900">
            « {nom} » ne peut pas s’afficher
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Le reste de la page fonctionne normalement. Code&nbsp;: {identifiant}
          </p>
          <Button
            variant="secondary"
            size="sm"
            icon={RotateCw}
            onClick={reessayer}
            className="mt-3"
          >
            Réessayer
          </Button>
        </div>
      )}
    >
      {children}
    </ErrorBoundary>
  )
}

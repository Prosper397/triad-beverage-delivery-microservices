import { Copy, CopyCheck, RotateCw, TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/Button'

import { ErrorBoundary } from './ErrorBoundary'

function CopierIdentifiant({ identifiant }: { identifiant: string }) {
  const [copie, setCopie] = useState(false)

  async function copier(): Promise<void> {
    try {
      await navigator.clipboard.writeText(identifiant)
      setCopie(true)
    } catch {
      // Presse-papiers refusé : le code reste affiché et sélectionnable.
    }
  }

  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm text-slate-600">
      <span>
        Code de l’erreur&nbsp;:{' '}
        <code className="select-all font-sans font-bold tracking-widest text-slate-900">
          {identifiant}
        </code>
      </span>
      <Button
        variant="ghost"
        size="sm"
        icon={copie ? CopyCheck : Copy}
        onClick={() => {
          void copier()
        }}
      >
        <span aria-live="polite">{copie ? 'Copié' : 'Copier le code'}</span>
      </Button>
    </div>
  )
}

/** Dernier recours : l'écran entier n'a pas pu s'afficher. */
export function ErreurPage({ cle, children }: { cle?: unknown; children: ReactNode }) {
  return (
    <ErrorBoundary
      cle={cle}
      secours={(identifiant) => (
        <div role="alert" className="grid min-h-[70dvh] place-items-center px-4 py-8 text-center">
          <div className="max-w-md">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-warning-soft text-warning">
              <TriangleAlert aria-hidden="true" className="size-6" />
            </span>
            <h1 className="mt-4 titre-page">Un petit souci d’affichage</h1>
            <p className="mt-2 text-base text-slate-600">
              Cette page n’a pas pu s’afficher. Vos commandes et vos données sont en sécurité.
              Rechargez la page : cela suffit presque toujours.
            </p>
            <Button
              size="lg"
              icon={RotateCw}
              onClick={() => window.location.reload()}
              className="mt-6"
            >
              Recharger la page
            </Button>
            <CopierIdentifiant identifiant={identifiant} />
          </div>
        </div>
      )}
    >
      {children}
    </ErrorBoundary>
  )
}

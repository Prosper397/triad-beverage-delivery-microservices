import { RotateCw, WifiOff } from 'lucide-react'

import { Button } from './ui/Button'

interface RetryErrorProps {
  message: string
  onRetry: () => void
}

/** Erreur de chargement d'une section, avec bouton de nouvelle tentative. */
export function RetryError({ message, onRetry }: RetryErrorProps) {
  return (
    <div
      role="alert"
      className="flex animate-fade flex-col items-center rounded-xl bg-danger-soft px-4 py-6 text-center"
    >
      <WifiOff aria-hidden="true" className="size-6 text-danger" />
      <p className="mt-2 text-sm font-medium text-danger">{message}</p>
      <p className="mt-1 text-sm text-slate-700">
        Vos données sont en sécurité. Si le problème continue, vérifiez votre connexion internet.
      </p>
      <Button variant="secondary" size="sm" icon={RotateCw} onClick={onRetry} className="mt-3">
        Réessayer
      </Button>
    </div>
  )
}

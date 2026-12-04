import { FormAlert } from './FormAlert'

interface RetryErrorProps {
  message: string
  onRetry: () => void
}

/** Erreur de chargement d'une section, avec bouton de nouvelle tentative. */
export function RetryError({ message, onRetry }: RetryErrorProps) {
  return (
    <div className="space-y-2">
      <FormAlert variant="error">{message}</FormAlert>
      <button
        type="button"
        onClick={onRetry}
        className="text-xs font-semibold text-brand-600 underline"
      >
        Réessayer
      </button>
    </div>
  )
}

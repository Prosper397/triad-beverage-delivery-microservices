import { Spinner } from './ui/Spinner'

export function PageLoader() {
  return (
    <div
      role="status"
      aria-label="Chargement de la page"
      className="grid min-h-[60dvh] place-items-center text-brand-700"
    >
      <Spinner className="size-8" />
    </div>
  )
}

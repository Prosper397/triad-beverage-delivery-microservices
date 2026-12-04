export function PageLoader() {
  return (
    <div
      role="status"
      aria-label="Chargement de la page"
      className="grid min-h-dvh place-items-center bg-[#f7f8f5]"
    >
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
    </div>
  )
}

/** Accès direct au contenu, visible seulement au clavier. */
export function SkipLink() {
  return (
    <a
      href="#contenu"
      className="sr-only z-50 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-on-brand focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
    >
      Aller au contenu
    </a>
  )
}

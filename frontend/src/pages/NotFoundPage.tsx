import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-5 text-center">
      <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
        404
      </span>
      <h1 className="text-xl font-bold text-slate-900">Page introuvable</h1>
      <p className="text-sm leading-relaxed text-slate-500">
        Cette adresse ne correspond à aucun écran de l’application.
      </p>
      <Link
        to="/"
        className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
      >
        Retour à l’accueil
      </Link>
    </main>
  )
}
